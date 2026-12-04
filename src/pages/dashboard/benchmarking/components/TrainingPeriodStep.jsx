import Box from '@mui/material/Box';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import FormControlLabel from '@mui/material/FormControlLabel';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { DatePicker } from '@/components/common/DatePicker/DatePicker';
import { noto, C } from '@/pages/dashboard/emission/emissionTheme';
import { StepCard } from './StepCard';
import { Banner } from './Banner';

// 'YYYY-MM-DD' → 'DD/MM/YY'
const ddmmyy = (ymd) => {
  const [y, m, d] = ymd.split('-');
  return `${d}/${m}/${y.slice(2)}`;
};

/**
 * Step 5 — Select Training Data Period (PROJECT_DOCUMENTATION.md §4 Step 5). Not gated behind
 * Equipment selection. `trainingValidation` (from benchmarkingLogic.validateTrainingPeriod) gives
 * the resolved start/end plus an error (From > To) or warning (To in the future).
 */
export const TrainingPeriodStep = ({
  mode,
  fromDate,
  toDate,
  days,
  trainingValidation,
  onModeChange,
  onFromDateChange,
  onToDateChange,
  onDaysChange,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <StepCard step={5} title="Select Training Data Period">
      <RadioGroup row value={mode} onChange={(e) => onModeChange(e.target.value)}>
        <FormControlLabel
          value="dateRange"
          control={<Radio size="small" />}
          label="Enter From and To dates"
        />
        <FormControlLabel
          value="numberOfDays"
          control={<Radio size="small" />}
          label="Specify number of days"
        />
      </RadioGroup>

      {mode === 'dateRange' ? (
        <Box sx={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <DatePicker label="From date" value={fromDate} onChange={onFromDateChange} max={today} />
          <DatePicker label="To date" value={toDate} onChange={onToDateChange} max={today} />
        </Box>
      ) : (
        <TextField
          type="number"
          label="Number of days of training data"
          value={days}
          onChange={(e) => onDaysChange(Math.min(3650, Math.max(1, Number(e.target.value) || 1)))}
          slotProps={{ htmlInput: { min: 1, max: 3650 } }}
          sx={{ width: 260 }}
        />
      )}

      {trainingValidation.error && <Banner variant="error">{trainingValidation.error}</Banner>}
      {trainingValidation.warning && (
        <Banner variant="warning">{trainingValidation.warning}</Banner>
      )}
      {trainingValidation.startDate && trainingValidation.endDate && (
        <Typography sx={{ fontFamily: noto, fontSize: 11.5, color: C.subtle }}>
          Training period: <b>{ddmmyy(trainingValidation.startDate)}</b> to{' '}
          <b>{ddmmyy(trainingValidation.endDate)}</b>
        </Typography>
      )}
    </StepCard>
  );
};
