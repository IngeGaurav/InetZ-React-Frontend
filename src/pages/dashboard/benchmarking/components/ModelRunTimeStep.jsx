import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { noto, C } from '@/pages/dashboard/emission/emissionTheme';
import { StepCard } from './StepCard';

/**
 * Step 6 — Select Model Run Time (PROJECT_DOCUMENTATION.md §4 Step 6). Any time of day is valid;
 * this only captures the value — no scheduling exists yet.
 */
export const ModelRunTimeStep = ({ value, onChange }) => (
  <StepCard step={6} title="Select Model Run Time">
    <TextField
      type="time"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      sx={{ width: 180 }}
    />
    <Typography sx={{ fontFamily: noto, fontSize: 12, color: C.subtle }}>
      This UI captures the desired run time; a scheduling/trigger mechanism will be required to
      execute the model automatically.
    </Typography>
  </StepCard>
);
