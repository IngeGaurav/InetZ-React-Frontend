import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import { ConfirmDialog } from '@/components/common/ConfirmDialog/ConfirmDialog';
import { DatePicker } from '@/components/common/DatePicker/DatePicker';
import { Dropdown } from '@/components/common/Dropdown/Dropdown';
import { PageTitle } from '@/components/common/PageTitle/PageTitle';
import { PrintIcon, SaveIcon, SlidersIcon } from '@/components/icons';
import { queryKeys } from '@/constants/queryKeys';
import { ROUTES } from '@/constants/routes';
import { closeRecalcPrompt } from '@/redux/slices/recalcSlice';
import { emissionsService } from '@/services/emissionsService';
import { C, dm, noto } from '@/pages/dashboard/emission/emissionTheme';
import { PageHeader } from '@/pages/dashboard/emission/components/PageHeader';
import { cardSx } from '@/pages/dashboard/emission/components/ChartCard';
import { pageContainerSx } from '@/pages/dashboard/emission/components/Layout';
import { componentTokens } from '@/theme';
import inetzLogo from '@/assets/brand/inetz-logo.png';
import { CustomizeTable } from './components/CustomizeTable';
import { ALL, useCustomizeData } from './hooks/useCustomizeData';
import { buildPrintHtml } from './customizeData';

const t = componentTokens;

const toYmd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const FILTERS = [
  ['site', 'Site'],
  ['plant', 'Plant'],
  ['fuel', 'Fuel'],
  ['type', 'Type'],
];

/**
 * GHG Setup -> Customize (/GHG_setup/customize) - port of Angular's CustomizeViewComponent at
 * `#/dashboard/customize` (docs/GHG_setup/CUSTOMIZE_ANALYSIS.md). Lists every emission source of the
 * user's sites with its default emission factors and four editable custom-factor columns; the
 * actions are Print Input, Save Data and Recalculate Emissions / Complete Setup.
 *
 * LAYOUT: the table card fills the page height and scrolls INSIDE, with the action bar pinned
 * under it - so the three buttons are always visible. (In Angular the table body is
 * `calc(100vh - 180px)` tall but sits below ~210px of header/padding, which pushes the buttons
 * below the fold - the reason they could not be seen; analysis B.1.)
 */
const CustomizePage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const data = useCustomizeData();
  const tableAreaRef = useRef(null);
  // Visible width of the scroll area (keeps the empty message centred in what can be seen).
  const [areaWidth, setAreaWidth] = useState(0);
  useEffect(() => {
    const el = tableAreaRef.current;
    if (!el) {
      return undefined;
    }
    const measure = () => setAreaWidth(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  });

  // Recalculate flow: date dialog -> "are you sure" -> completeSetup (Angular's two steps).
  const [step, setStep] = useState(null); // null | 'date' | 'confirm'
  const [date, setDate] = useState('');
  const runDateQ = useQuery({
    queryKey: queryKeys.ghgSetup.runDate(),
    queryFn: emissionsService.getRunDate,
    enabled: step === 'date',
    staleTime: 0,
  });
  const [seededFrom, setSeededFrom] = useState(null);
  if (step === 'date' && runDateQ.data && seededFrom !== runDateQ.data) {
    setSeededFrom(runDateQ.data);
    const d = new Date(runDateQ.data);
    setDate(Number.isNaN(d.getTime()) ? toYmd(new Date()) : toYmd(d));
  }

  const recalc = useMutation({
    mutationFn: () => emissionsService.completeSetup(date),
    onSuccess: async () => {
      toast.success('Setup completed successfully.');
      dispatch(closeRecalcPrompt()); // a recalculation was just started - no need to ask again
      await data.refreshProgress();
      navigate(ROUTES.LANDING);
    },
    onError: (e) => toast.error(e?.serverMessage || 'Recalculation could not be started.'),
    onSettled: () => setStep(null),
  });

  const printTable = () => {
    const w = window.open('', '', 'height=600,width=1020');
    if (!w) {
      toast.error('Allow pop-ups for this site to print.');
      return;
    }
    const logo = new URL(inetzLogo, window.location.origin).href;
    w.document.open();
    w.document.write(buildPrintHtml(data.visibleRows, data.getCustom, logo));
    w.document.close();
    w.onload = () => w.print();
  };

  const bar = (
    <Box
      sx={{
        flex: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: '10px',
        p: '12px 16px',
        borderTop: `1px solid ${C.divider}`,
        bgcolor: C.card,
      }}
    >
      <Button variant="outlined" startIcon={<PrintIcon size={15} />} onClick={printTable}>
        Print Input
      </Button>
      <Button
        startIcon={<SaveIcon size={15} />}
        disabled={data.isSaving}
        onClick={() => data.save()}
      >
        {data.isSaving ? 'Please wait...' : 'Save Data'}
      </Button>
      {data.canRecalculate && !data.showProgress && (
        <Button variant="tonal" onClick={() => setStep('date')}>
          {data.recalcLabel}
        </Button>
      )}
    </Box>
  );

  return (
    <>
      <PageTitle title="Customize" />
      <Box
        sx={{
          fontFamily: dm,
          color: C.pageText,
          bgcolor: C.page,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          px: '18px',
          pb: '16px',
          ...pageContainerSx,
        }}
      >
        <PageHeader
          icon={<SlidersIcon size={19} />}
          title="Customize"
          subtitle="GHG Inventory Setup"
        />

        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            pt: '12px',
          }}
        >
          {data.showProgress && (
            <Box sx={{ ...cardSx, p: '10px 14px' }}>
              <Typography
                sx={{ fontFamily: noto, fontSize: 12, fontWeight: 600, color: C.muted, mb: '6px' }}
              >
                GHG calculations in progress ({data.progress}% complete)
              </Typography>
              <LinearProgress variant="determinate" value={data.progress} />
            </Box>
          )}

          {data.isLoading && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress size={28} aria-label="Loading" />
            </Box>
          )}

          {data.isError && (
            <Box
              sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1.5 }}
            >
              <Typography sx={{ fontFamily: noto, fontSize: 13, color: C.errorText }}>
                Could not load the emission sources.
              </Typography>
              <Button variant="outlined" onClick={data.refetch}>
                Retry
              </Button>
            </Box>
          )}

          {!data.isLoading && !data.isError && (
            <Box
              sx={{
                ...cardSx,
                flex: 1,
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              <Box
                sx={{
                  flex: 'none',
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: '12px',
                  flexWrap: 'wrap',
                  p: '12px 16px',
                  borderBottom: `1px solid ${C.divider}`,
                }}
              >
                {FILTERS.map(([key, label]) => (
                  <Dropdown
                    key={key}
                    label={label}
                    width={190}
                    compact
                    options={[ALL, ...data.options[key]]}
                    value={data.filters[key]}
                    onChange={(v) => data.setFilter(key, v)}
                    searchable
                  />
                ))}
                <Typography
                  sx={{ ml: 'auto', fontFamily: noto, fontSize: 12, color: t.text.label }}
                >
                  {data.visibleRows.length} of {data.rows.length} sources
                </Typography>
              </Box>

              <Box
                ref={tableAreaRef}
                sx={{
                  flex: 1,
                  minHeight: 0,
                  overflow: 'auto',
                  scrollbarWidth: 'thin',
                  scrollbarColor: `${C.n200} transparent`,
                }}
              >
                <CustomizeTable
                  rows={data.visibleRows}
                  getCustom={data.getCustom}
                  setCustom={data.setCustom}
                  width={areaWidth}
                />
              </Box>

              {bar}
            </Box>
          )}
        </Box>
      </Box>

      <ConfirmDialog
        open={step === 'date'}
        title={`Select ${data.recalcLabel} Date`}
        confirmLabel={data.recalcLabel}
        cancelLabel="Cancel"
        onClose={() => setStep(null)}
        onConfirm={() => date && setStep('confirm')}
      >
        <DatePicker
          label="Recalculate from"
          value={date}
          onChange={setDate}
          max={toYmd(new Date())}
          clearable={false}
        />
      </ConfirmDialog>
      <ConfirmDialog
        open={step === 'confirm'}
        title="Confirm Action"
        message="Are you sure you want to proceed?"
        confirmLabel="Yes"
        cancelLabel="No"
        loading={recalc.isPending}
        onClose={() => setStep(null)}
        onConfirm={() => recalc.mutate()}
      />
    </>
  );
};

export default CustomizePage;
