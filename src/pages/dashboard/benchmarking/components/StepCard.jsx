import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { cardSx, CardHeader } from '@/pages/dashboard/emission/components/ChartCard';
import { compact } from '@/pages/dashboard/emission/components/Layout';
import { noto, C } from '@/pages/dashboard/emission/emissionTheme';

const stepBadgeSx = {
  width: 24,
  height: 24,
  flex: 'none',
  borderRadius: '50%',
  bgcolor: C.tintBg,
  color: C.orangeDeep,
  display: 'grid',
  placeItems: 'center',
  fontFamily: noto,
  fontSize: 12,
  fontWeight: 800,
};

/**
 * Card wrapper for one wizard step (PROJECT_DOCUMENTATION.md §4). `locked` renders the
 * "Complete Step 1 first." placeholder instead of `children` — every step past Equipment is
 * gated the same way.
 */
export const StepCard = ({ step, title, subtitle, locked = false, children }) => (
  <Box
    sx={{
      ...cardSx,
      p: '14px 16px',
      [compact]: { p: '12px 14px' },
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
    }}
  >
    <CardHeader
      title={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
          <Box sx={stepBadgeSx}>{step}</Box>
          {title}
        </Box>
      }
      subtitle={subtitle}
    />
    {locked ? (
      <Typography sx={{ fontFamily: noto, fontSize: 12.5, color: C.faint }}>
        Complete Step 1 first.
      </Typography>
    ) : (
      children
    )}
  </Box>
);
