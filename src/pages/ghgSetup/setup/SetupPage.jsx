import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import { PageTitle } from '@/components/common/PageTitle/PageTitle';
import { SettingsIcon } from '@/components/icons';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/hooks/useAuth';
import { markChangesDetected, requestRecalcPrompt } from '@/redux/slices/recalcSlice';
import { hasDashboardAccess } from '@/utils/accessUtils';
import { C, dm, noto } from '@/pages/dashboard/emission/emissionTheme';
import { PageHeader } from '@/pages/dashboard/emission/components/PageHeader';
import { pageContainerSx } from '@/pages/dashboard/emission/components/Layout';
import { useSetupData } from './hooks/useSetupData';
import { SetupForm } from './components/SetupForm';

/**
 * GHG Setup → Setup (/GHG_setup/setup, the default tab of the GHG Setup group) — port of Angular's
 * OrganizationFormComponent at `#/dashboard` (docs/GHG_setup/SETUP_ANALYSIS.md). Edits the single
 * organisation record (name, address, contact, country, emission-factor database, GWP version,
 * baseline year, organisational boundary, equity share) via GET/POST /general/organisation.
 *
 * Deviations from Angular (analysis section F): a save is only reported as successful when the
 * backend says so, the address dialog's Cancel discards, a failed load blocks the form (so it can't
 * insert a duplicate organisation), and the "recalculate?" prompt Angular shows on leaving the page
 * after an Equity Share change is NOT ported yet (open item GS-1).
 */
const SetupPage = () => {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const { org, orgFetchedAt, databases, countries, isLoading, isError, refetch, mutation } =
    useSetupData();
  // "Settings saved" note: set by a successful save, cleared by the next edit.
  const [saved, setSaved] = useState(false);
  const clearSaved = useCallback(() => setSaved(false), []);

  // Leaving the page after an Equity Share change offers a recalculation (GS-1).
  useEffect(() => () => dispatch(requestRecalcPrompt()), [dispatch]);

  // Angular: the component sends the USER role back to the landing page.
  if (!hasDashboardAccess(user)) {
    return <Navigate to={ROUTES.LANDING} replace />;
  }

  return (
    <>
      <PageTitle title="Setup" />
      <Box
        sx={{
          fontFamily: dm,
          color: C.pageText,
          bgcolor: C.page,
          minHeight: '100%',
          px: '18px',
          pb: '22px',
          ...pageContainerSx,
        }}
      >
        <PageHeader
          icon={<SettingsIcon size={19} />}
          title="GHG Setup"
          subtitle="Organisation details and GHG accounting settings"
        />

        <Box sx={{ pt: '12px' }}>
          {isLoading && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress size={28} aria-label="Loading organisation details" />
            </Box>
          )}

          {!isLoading && isError && (
            <Box
              sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1.5 }}
            >
              <Typography sx={{ fontFamily: noto, fontSize: 13, color: C.errorText }}>
                Could not load the organisation details. Saving is disabled until they load.
              </Typography>
              <Button variant="outlined" onClick={refetch}>
                Retry
              </Button>
            </Box>
          )}

          {!isLoading && !isError && (
            <SetupForm
              // New key per (re)fetch: a save re-seeds the form from the server row.
              key={orgFetchedAt}
              org={org}
              databases={databases}
              countries={countries}
              isSaving={mutation.isPending}
              saved={saved}
              onEdit={clearSaved}
              onSave={(payload) =>
                mutation.mutate(payload, {
                  onSuccess: () => {
                    setSaved(true);
                    // Angular flags "changes detected" only when an existing, non-empty Equity
                    // Share was changed (analysis B.3) — other settings never prompt.
                    if (org?.share && payload.share !== org.share) {
                      dispatch(markChangesDetected());
                    }
                  },
                })
              }
            />
          )}
        </Box>
      </Box>
    </>
  );
};

export default SetupPage;
