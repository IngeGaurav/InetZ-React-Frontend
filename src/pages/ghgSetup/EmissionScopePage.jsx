import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { AppTabs } from '@/components/common/AppTabs/AppTabs';
import { Dropdown } from '@/components/common/Dropdown/Dropdown';
import { InfoTip } from '@/components/common/InfoTip/InfoTip';
import { NoAccessState } from '@/components/common/NoAccessState/NoAccessState';
import { PageTitle } from '@/components/common/PageTitle/PageTitle';
import { ROUTES } from '@/constants/routes';
import { queryKeys } from '@/constants/queryKeys';
import { requestRecalcPrompt } from '@/redux/slices/recalcSlice';
import { selectCurrentUser } from '@/redux/slices/authSlice';
import { emissionDashboardService } from '@/services/emissionDashboardService';
import { hasDashboardAccess, isWriteAccess } from '@/utils/accessUtils';
import { C, noto } from '@/pages/dashboard/emission/emissionTheme';
import { PageHeader } from '@/pages/dashboard/emission/components/PageHeader';
import { pageContainerSx } from '@/pages/dashboard/emission/components/Layout';

/**
 * Shared page shell for the per-site emission tabs of GHG Setup (Scope 1 and Scope 2): the title
 * row with the Site dropdown (sites without write access greyed out), the tab strip with help
 * tooltips, the no-access state, and the recalculate-on-leave hook.
 *
 * The site is chosen in the title row (Angular chose it from a sidebar sub-menu) and lives in the
 * URL (`?siteId=&siteName=`) so it survives a reload; without one the first accessible site is used
 * - what Angular's menu click does. Each tab is remounted per site and per tab, as Angular's
 * `*ngIf`'d tab components are: it loads its own data when it opens and unsaved edits do not
 * survive a switch. Leaving the page offers a recalculation if anything was saved (GS-1).
 *
 * @param title     page title / header ("Scope 1 Emissions")
 * @param icon      header icon element
 * @param tabs      [{ key, label, tip, Component }] - `Component` receives `{ siteId }`
 */
const EmissionScopePage = ({ title, icon, tabs }) => {
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const [params, setParams] = useSearchParams();
  const [tabIndex, setTabIndex] = useState(0);

  const sitesQ = useQuery({
    queryKey: queryKeys.emissionDashboard.sites(),
    queryFn: emissionDashboardService.getSites,
  });
  const sites = useMemo(() => sitesQ.data ?? [], [sitesQ.data]);

  // Ask "recalculate?" when the user leaves this page after saving something.
  useEffect(() => () => dispatch(requestRecalcPrompt()), [dispatch]);

  const urlSiteId = params.get('siteId');
  // The access list comes from GET /user/dtls after login (App.jsx); until it arrives
  // (`undefined`) nobody can be judged to lack access. SUPER_ADMIN needs no list.
  const accessKnown = user?.role === 'SUPER_ADMIN' || user?.userSiteAccessDetails !== undefined;
  const accessFailed = !accessKnown && !!user?.accessError;
  const firstAccessible = sites.find((s) => isWriteAccess(user, s.id));
  const siteId = urlSiteId || (firstAccessible ? String(firstAccessible.id) : '');
  const site = sites.find((s) => String(s.id) === String(siteId));

  const pickSite = (name) => {
    const next = sites.find((s) => s.name === name);
    if (next) {
      setParams({ siteId: String(next.id), siteName: next.name ?? '' }, { replace: true });
    }
  };

  // Angular: users without dashboard access are sent back to the landing page.
  if (!hasDashboardAccess(user)) {
    return <Navigate to={ROUTES.LANDING} replace />;
  }

  const ActiveTab = tabs[tabIndex].Component;
  const noAccess = accessKnown && !sitesQ.isPending && sites.length > 0 && !siteId;

  return (
    <>
      <PageTitle title={title} />
      <Box
        sx={{
          color: C.pageText,
          bgcolor: C.page,
          minHeight: '100%',
          px: '18px',
          pb: '22px',
          ...pageContainerSx,
        }}
      >
        <PageHeader icon={icon} title={title} subtitle="GHG Inventory Setup">
          {sites.length > 0 && !noAccess && (
            <Dropdown
              label="Site"
              width={220}
              options={sites.map((s) => s.name)}
              value={site?.name ?? 'Select Site'}
              onChange={pickSite}
              isOptionDisabled={(name) => {
                const s = sites.find((x) => x.name === name);
                return !s || !isWriteAccess(user, s.id);
              }}
              disabledHint="You don't have access to this site."
            />
          )}
        </PageHeader>

        <Box sx={{ pt: '12px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {accessFailed && (
            <Typography sx={{ fontFamily: noto, fontSize: 13, color: C.errorText }}>
              Could not load your site access. Please reload the page.
            </Typography>
          )}

          {(sitesQ.isPending || (!accessKnown && !accessFailed)) && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress size={26} aria-label="Loading sites" />
            </Box>
          )}

          {sitesQ.isError && (
            <Typography sx={{ fontFamily: noto, fontSize: 13, color: C.errorText }}>
              Could not load the sites.
            </Typography>
          )}

          {noAccess && (
            <NoAccessState
              title="No site access"
              description="You don't have edit access to any site, so there are no emission sources for you to manage here. Ask an administrator to grant you access to a site."
              action={
                <Button component={Link} to={ROUTES.LANDING} variant="outlined">
                  Back to home
                </Button>
              }
            />
          )}

          {siteId && (
            <>
              <AppTabs
                tabs={tabs.map((tab, i) => ({
                  key: tab.key,
                  badge: i + 1,
                  label: (
                    <Box
                      component="span"
                      sx={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}
                    >
                      {tab.label}
                      <InfoTip title={tab.label} text={tab.tip} width={320} />
                    </Box>
                  ),
                }))}
                value={tabIndex}
                onChange={setTabIndex}
              />
              {/* Remounted per site AND per tab, as Angular's *ngIf'd tab components are: each tab
                  loads its own data when it opens, and unsaved edits do not survive a switch. */}
              <ActiveTab key={`${tabIndex}-${siteId}`} siteId={siteId} />
            </>
          )}
        </Box>
      </Box>
    </>
  );
};

export default EmissionScopePage;
