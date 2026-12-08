import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { PageTitle } from '@/components/common/PageTitle/PageTitle';
import { GaugeIcon, RefreshIcon } from '@/components/icons';
import { C, dm, noto } from '@/pages/dashboard/emission/emissionTheme';
import { PageHeader } from '@/pages/dashboard/emission/components/PageHeader';
import { pageContainerSx, Row, Cell } from '@/pages/dashboard/emission/components/Layout';
import { useBenchmarkingWizard } from './hooks/useBenchmarkingWizard';
import { Banner } from './components/Banner';
import { EquipmentStep } from './components/EquipmentStep';
import { KpiStep } from './components/KpiStep';
import { LoadTagStep } from './components/LoadTagStep';
import { AdditionalTagsStep } from './components/AdditionalTagsStep';
import { TrainingPeriodStep } from './components/TrainingPeriodStep';
import { ReportDialog } from './components/ReportDialog';

/**
 * Equipment Benchmarking & Optimization (/dashboard/equipment-benchmarking) — React port of the
 * Python/Streamlit configuration wizard documented in PROJECT_DOCUMENTATION.md. It is purely an
 * input-collection wizard for a future optimization model; nothing here runs or schedules that
 * model yet. See docs/EQUIPMENT_BENCHMARKING_ANALYSIS.md for the data-source decision (the
 * workbook is parsed client-side — no backend route exists for this feature yet) and deviations
 * from the Streamlit app.
 */
const EquipmentBenchmarkingPage = () => {
  const wizard = useBenchmarkingWizard();
  const [reportOpen, setReportOpen] = useState(false);

  if (wizard.isLoading) {
    return <Box sx={{ p: '40px', fontFamily: noto, color: C.subtle }}>Loading equipment data…</Box>;
  }

  if (wizard.isError) {
    return (
      <Box sx={{ p: '24px', ...pageContainerSx }}>
        <Banner variant="error">
          {wizard.loadError?.message ?? 'Could not load the workbook.'}
        </Banner>
      </Box>
    );
  }

  const stepsLocked = !wizard.equipmentKey;
  const tagStepsLocked = !wizard.equipmentKey || !wizard.assetKey;

  return (
    <>
      <PageTitle title="Equipment Benchmarking" />
      <Box
        sx={{
          fontFamily: dm,
          color: C.pageText,
          bgcolor: C.page,
          minHeight: '100%',
          px: '18px',
          pb: '28px',
          ...pageContainerSx,
        }}
      >
        <PageHeader
          icon={<GaugeIcon size={19} />}
          title="Equipment Benchmarking & Optimization"
          subtitle="Configure the inputs for an equipment optimization / benchmarking model run"
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Typography sx={{ fontFamily: noto, fontSize: 11, color: C.faint }}>
              Source: <b>{wizard.sourcePath}</b>
            </Typography>
            <Button
              variant="outlined"
              size="small"
              startIcon={<RefreshIcon size={14} />}
              disabled={wizard.isRefreshing}
              onClick={wizard.refresh}
            >
              Refresh Data
            </Button>
          </Box>
        </PageHeader>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '14px', pb: '4px' }}>
          {wizard.dataWarnings.map((w) => (
            <Banner key={w} variant="warning">
              {w}
            </Banner>
          ))}
        </Box>

        {/* Two steps per row once there's room (the container is the content area, not the
            viewport — see pageContainerSx); each pair stacks to one column below that. */}
        <Row cols={{ base: '1fr', 820: '1fr 1fr' }}>
          <Cell>
            <EquipmentStep
              equipmentOptions={wizard.equipmentOptions}
              equipmentName={wizard.equipmentName}
              equipmentError={wizard.equipmentError}
              onSelectEquipment={wizard.selectEquipment}
              assetOptions={wizard.assetOptions}
              assetName={wizard.assetName}
              assetError={wizard.assetError}
              assetIsEmpty={wizard.assetIsEmpty}
              onSelectAsset={wizard.selectAsset}
            />
          </Cell>
          <Cell>
            <KpiStep
              locked={stepsLocked}
              kpiOptions={wizard.kpiOptions}
              kpiWarnings={wizard.kpiWarnings}
              kpiIsEmpty={wizard.kpiIsEmpty}
              kpi={wizard.kpi}
              kpiDirection={wizard.kpiDirection}
              onSelect={wizard.selectKpi}
            />
          </Cell>
        </Row>

        <Row cols={{ base: '1fr', 820: '1fr 1fr' }}>
          <Cell>
            <LoadTagStep
              locked={tagStepsLocked}
              activeTagsEmpty={wizard.activeTagsEmpty}
              activeTags={wizard.activeTags}
              loadTag={wizard.loadTag}
              onSelect={wizard.selectLoadTag}
            />
          </Cell>
          <Cell>
            <AdditionalTagsStep
              locked={tagStepsLocked}
              activeTagsEmpty={wizard.activeTagsEmpty}
              pool={wizard.additionalTagPool}
              selected={wizard.additionalTags}
              onChange={wizard.setAdditionalTags}
            />
          </Cell>
        </Row>

        <Row cols={{ base: '1fr', 820: '1fr 1fr' }}>
          <Cell>
            <TrainingPeriodStep
              mode={wizard.trainingPeriodMode}
              fromDate={wizard.trainingFromDate}
              toDate={wizard.trainingToDate}
              days={wizard.trainingDays}
              trainingValidation={wizard.trainingValidation}
              onModeChange={wizard.setTrainingPeriodMode}
              onFromDateChange={wizard.setTrainingFromDate}
              onToDateChange={wizard.setTrainingToDate}
              onDaysChange={wizard.setTrainingDays}
            />
          </Cell>
          <Cell>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                height: '100%',
              }}
            >
              <Button variant="outlined" onClick={() => setReportOpen(true)}>
                View Report
              </Button>
              <Button variant="contained">Submit</Button>
            </Box>
          </Cell>
        </Row>
      </Box>

      <ReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        equipmentName={wizard.equipmentName}
        equipmentId={wizard.equipmentId}
        assetName={wizard.assetName}
        kpi={wizard.kpi}
        kpiDirection={wizard.kpiDirection}
        loadTag={wizard.loadTag}
        additionalTags={wizard.additionalTags}
        trainingValidation={wizard.trainingValidation}
        modelRunTime={wizard.modelRunTime}
        readiness={wizard.readiness}
      />
    </>
  );
};

export default EquipmentBenchmarkingPage;
