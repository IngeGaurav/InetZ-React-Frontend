import Box from '@mui/material/Box';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import FormControlLabel from '@mui/material/FormControlLabel';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { DatePicker } from '@/components/common/DatePicker/DatePicker';
import { noto, C } from '@/pages/dashboard/emission/emissionTheme';
import {
  todayYmd,
  maxTrainingFromYmd,
  minTrainingToYmd,
  MIN_TRAINING_DAYS,
} from '../benchmarkingLogic';
import { StepCard } from './StepCard';
import { Banner } from './Banner';

// 'YYYY-MM-DD' → 'DD/MM/YYYY'
const ddmmyyyy = (ymd) => {
  const [y, m, d] = ymd.split('-');
  return `${d}/${m}/${y}`;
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
  const today = todayYmd();
  const maxFromDate = maxTrainingFromYmd();
  const minToDate = minTrainingToYmd(fromDate);
  return (
    <StepCard step={5} title="Select Training Data Period (Minimum 1 year)">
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
          <DatePicker
            label="From date"
            value={fromDate}
            onChange={onFromDateChange}
            max={maxFromDate}
            placeholder="DD_MM_YYYY"
          />
          <DatePicker
            label="To date"
            value={toDate}
            onChange={onToDateChange}
            min={minToDate || undefined}
            max={today}
            placeholder="DD_MM_YYYY"
          />
        </Box>
      ) : (
        <TextField
          type="number"
          label="Number of days of training data"
          value={days}
          onChange={(e) => {
            const raw = e.target.value;
            if (raw === '') {
              onDaysChange('');
              return;
            }
            const n = Number(raw);
            onDaysChange(Number.isNaN(n) ? '' : Math.min(3650, Math.max(0, n)));
          }}
          slotProps={{ htmlInput: { min: MIN_TRAINING_DAYS, max: 3650 } }}
          sx={{ width: 260 }}
        />
      )}

      {trainingValidation.error && <Banner variant="error">{trainingValidation.error}</Banner>}
      {trainingValidation.warning && (
        <Banner variant="warning">{trainingValidation.warning}</Banner>
      )}
      {trainingValidation.startDate && trainingValidation.endDate && (
        <Typography sx={{ fontFamily: noto, fontSize: 11.5, color: C.subtle }}>
          Training period: <b>{ddmmyyyy(trainingValidation.startDate)}</b> to{' '}
          <b>{ddmmyyyy(trainingValidation.endDate)}</b>
        </Typography>
      )}
    </StepCard>
  );
};
