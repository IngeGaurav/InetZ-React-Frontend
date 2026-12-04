import Typography from '@mui/material/Typography';
import { Dropdown } from '@/components/common/Dropdown/Dropdown';
import { noto, C } from '@/pages/dashboard/emission/emissionTheme';
import { StepCard } from './StepCard';
import { Banner } from './Banner';
import { KPI_PLACEHOLDER } from '../hooks/useBenchmarkingWizard';

/**
 * Step 2 — Select Variable for Optimization (KPI) (PROJECT_DOCUMENTATION.md §4 Step 2). Gated
 * behind Step 1; conflicting-direction KPIs are already excluded from `options` by the hook.
 */
export const KpiStep = ({
  locked,
  kpiOptions,
  kpiWarnings,
  kpiIsEmpty,
  kpi,
  kpiDirection,
  onSelect,
}) => {
  const options = [KPI_PLACEHOLDER, ...kpiOptions.map((o) => o.kpi)];
  return (
    <StepCard step={2} title="Select Variable for Optimization (KPI)" locked={locked}>
      {kpiWarnings.map((w) => (
        <Banner key={w} variant="warning">
          {w}
        </Banner>
      ))}
      {kpiIsEmpty ? (
        <Banner variant="warning">
          No KPI records were found for this equipment in the KPI sheet.
        </Banner>
      ) : (
        <>
          <Dropdown
            label="KPI"
            options={options}
            value={kpi ?? KPI_PLACEHOLDER}
            onChange={onSelect}
            width={280}
          />
          {kpi && (
            <Typography sx={{ fontFamily: noto, fontSize: 11.5, color: C.subtle }}>
              Direction: <b>{kpiDirection}</b>
            </Typography>
          )}
        </>
      )}
    </StepCard>
  );
};
