import Box from '@mui/material/Box';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import { dm, noto } from '@/pages/dashboard/emission/emissionTheme';
import { componentTokens } from '@/theme';

const t = componentTokens;

/** Title row for the Scope 1 dialogs: tinted icon tile + title + optional subtitle. */
export const DialogHeader = ({ icon, title, subtitle }) => (
  <DialogTitle
    sx={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-start', // theme default is space-between
      gap: '11px',
      p: '18px 24px 14px',
      borderBottom: `1px solid ${t.border.divider}`,
    }}
  >
    <Box
      sx={{
        width: 34,
        height: 34,
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
        bgcolor: t.chrome.iconTileBg,
        border: `1px solid ${t.tint.orangeBorder}`,
        borderRadius: '10px',
        color: t.brand.orangeDeep,
      }}
    >
      {icon}
    </Box>
    <Box sx={{ minWidth: 0 }}>
      <Typography
        component="span"
        sx={{
          display: 'block',
          fontFamily: dm,
          fontSize: 16,
          fontWeight: 800,
          color: t.text.heading,
          lineHeight: 1.2,
        }}
      >
        {title}
      </Typography>
      {subtitle && (
        <Typography
          component="span"
          sx={{ display: 'block', fontFamily: noto, fontSize: 11.5, color: t.text.label }}
        >
          {subtitle}
        </Typography>
      )}
    </Box>
  </DialogTitle>
);
