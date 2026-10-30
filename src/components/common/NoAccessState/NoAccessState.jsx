// Full-width "you can't use this" panel: tinted lock tile, title, explanation and an optional
// action. Themed with the app tokens (the older EmptyState is a CSS-module component).
//
// Usage:
//   <NoAccessState title="No site access" description="…" action={<Button>…</Button>} />
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { LockIcon } from '@/components/icons';
import { componentTokens } from '@/theme';

const t = componentTokens;

const NoAccessState = ({ title, description, action }) => (
  <Box
    role="status"
    sx={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      textAlign: 'center',
      gap: '10px',
      maxWidth: 520,
      mx: 'auto',
      mt: '48px',
      p: '36px 28px 32px',
      bgcolor: t.surface.card,
      border: `1px solid ${t.border.default}`,
      borderRadius: '16px',
      boxShadow: '0 12px 30px -22px rgba(60,45,25,0.35)',
    }}
  >
    <Box
      sx={{
        width: 60,
        height: 60,
        display: 'grid',
        placeItems: 'center',
        mb: '6px',
        bgcolor: t.chrome.iconTileBg,
        border: `1px solid ${t.tint.orangeBorder}`,
        borderRadius: '18px',
        color: t.brand.orangeDeep,
      }}
    >
      <LockIcon size={26} />
    </Box>
    <Typography
      component="h2"
      sx={{ m: 0, fontFamily: t.font.ui, fontSize: 18, fontWeight: 800, color: t.text.heading }}
    >
      {title}
    </Typography>
    {description && (
      <Typography
        sx={{ fontFamily: t.font.body, fontSize: 13, lineHeight: 1.6, color: t.text.secondary }}
      >
        {description}
      </Typography>
    )}
    {action && <Box sx={{ mt: '10px' }}>{action}</Box>}
  </Box>
);

export { NoAccessState };
