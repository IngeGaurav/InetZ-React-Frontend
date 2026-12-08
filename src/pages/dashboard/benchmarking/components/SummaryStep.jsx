import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { noto, C } from '@/pages/dashboard/emission/emissionTheme';
import { StepCard } from './StepCard';
import { Banner } from './Banner';
import { TagTable } from './TagTable';

const ddmmyy = (ymd) => {
  const [y, m, d] = ymd.split('-');
  return `${d}/${m}/${y.slice(2)}`;
};

const Field = ({ label, value }) => (
  <Box>
    <Typography sx={{ fontFamily: noto, fontSize: 11, fontWeight: 600, color: C.subtle }}>
      {label}
    </Typography>
    <Typography sx={{ fontFamily: noto, fontSize: 13, fontWeight: 700, color: C.title }}>
      {value ?? 'Not selected'}
    </Typography>
  </Box>
);

/**
 * Step 7 — Selection Summary + final readiness check (PROJECT_DOCUMENTATION.md §4 Step 7 / §4.4).
 * Read-only recap of every step's live state; unset fields always show a placeholder, never blank.
 */
export const SummaryStep = ({
  equipmentName,
  equipmentId,
  assetName,
  kpi,
  kpiDirection,
  loadTag,
  additionalTags,
  trainingValidation,
  modelRunTime,
  readiness,
}) => {
  const additionalList = Object.values(additionalTags);
  const trainingText =
    trainingValidation.startDate && trainingValidation.endDate
      ? `${ddmmyy(trainingValidation.startDate)} to ${ddmmyy(trainingValidation.endDate)}`
      : 'Not valid / not selected';

  return (
    <StepCard step={7} title="Selection Summary">
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: '18px' }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <Field label="Equipment" value={equipmentName} />
          {/* <Field label="Equip_id" value={equipmentId ?? (equipmentName ? 'Not available' : null)} /> */}
          <Field label="Asset" value={assetName} />
          <Field label="KPI" value={kpi} />
          <Field label="Direction" value={kpi ? (kpiDirection ?? 'Not specified') : null} />
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <Field
            label="Load Tag"
            value={
              loadTag
                ? `${loadTag.tagName} — ${loadTag.description ?? 'No description'} [${loadTag.uom ?? 'UOM not specified'}]`
                : null
            }
          />
          <Box>
            <Typography
              sx={{ fontFamily: noto, fontSize: 11, fontWeight: 600, color: C.subtle, mb: '6px' }}
            >
              Additional Tags ({additionalList.length})
            </Typography>
            {additionalList.length > 0 ? (
              <TagTable tags={additionalList} maxHeight={140} />
            ) : (
              <Typography sx={{ fontFamily: noto, fontSize: 12, color: C.faint }}>
                Not available
              </Typography>
            )}
          </Box>
        </Box>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: '18px' }}>
        <Field label="Training Data Period" value={trainingText} />
        {/* <Field label="Model Run Time" value={modelRunTime || null} /> */}
      </Box>

      {readiness ? (
        <Banner variant="success">
          Equipment, Asset, KPI, and Load Tag selections are complete. Additional tags are optional.
          Model execution and automatic scheduling are not yet implemented.
        </Banner>
      ) : (
        <Banner variant="info">
          Select an equipment, asset, KPI, and load tag to complete the required selections.
        </Banner>
      )}
    </StepCard>
  );
};
