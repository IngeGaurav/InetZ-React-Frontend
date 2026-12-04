import Box from '@mui/material/Box';
import { AlertTriangleIcon, InfoIcon, CheckCircleIcon, XCircleIcon } from '@/components/icons';
import { tokens } from '@/theme';
import { noto } from '@/pages/dashboard/emission/emissionTheme';

const VARIANTS = {
  info: { bg: tokens.color.semantic.infoBg, text: tokens.color.semantic.infoText, icon: InfoIcon },
  warning: {
    bg: tokens.color.semantic.warningBg,
    text: tokens.color.semantic.warningText,
    icon: AlertTriangleIcon,
  },
  error: {
    bg: tokens.color.semantic.errorBg,
    text: tokens.color.semantic.errorText,
    icon: XCircleIcon,
  },
  success: {
    bg: tokens.color.semantic.successBg,
    text: tokens.color.semantic.successText,
    icon: CheckCircleIcon,
  },
};

/**
 * Inline status banner (info/warning/error/success) for workbook data-quality warnings and
 * per-step messages (PROJECT_DOCUMENTATION.md §2.4, §4). `children` can be a single message or a
 * list of strings.
 */
export const Banner = ({ variant = 'info', children }) => {
  const v = VARIANTS[variant];
  const Icon = v.icon;
  const items = Array.isArray(children) ? children : [children];
  if (!items.length) {
    return null;
  }
  return (
    <Box
      sx={{
        display: 'flex',
        gap: '10px',
        alignItems: 'flex-start',
        p: '10px 14px',
        borderRadius: '10px',
        bgcolor: v.bg,
        color: v.text,
        fontFamily: noto,
        fontSize: 12.5,
        fontWeight: 600,
      }}
    >
      <Box sx={{ flex: 'none', mt: '1px', display: 'flex' }}>
        <Icon size={15} />
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {items.map((msg, i) => (
          // Messages are generated strings, not user keys; index is stable enough here.
          <Box key={i}>{msg}</Box>
        ))}
      </Box>
    </Box>
  );
};
