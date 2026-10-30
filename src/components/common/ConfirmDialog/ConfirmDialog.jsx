// Themed confirm dialog (title, message, optional extra content, No/Yes-style buttons). Port of
// the look of Angular's ConfirmationDialogComponent without its date picker (see
// RecalculatePrompt for the variant that has one).
//
// Usage:
//   <ConfirmDialog open={!!row} title="Delete entry?" message="Are you sure you want to delete?"
//     confirmLabel="Delete" destructive onConfirm={…} onClose={…} />
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import { componentTokens } from '@/theme';

const t = componentTokens;

const ConfirmDialog = ({
  open,
  title = 'Confirm Action',
  message,
  children,
  confirmLabel = 'Yes',
  cancelLabel = 'No',
  destructive = false,
  loading = false,
  onConfirm,
  onClose,
}) => (
  <Dialog open={open} onClose={loading ? undefined : onClose} maxWidth="xs" fullWidth>
    <DialogTitle sx={{ fontFamily: t.font.ui, fontWeight: 800 }}>{title}</DialogTitle>
    <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {message && (
        <Typography sx={{ fontFamily: t.font.body, fontSize: 13, color: t.text.body }}>
          {message}
        </Typography>
      )}
      {children && <Box>{children}</Box>}
    </DialogContent>
    <DialogActions>
      <Button variant="outlined" onClick={onClose} disabled={loading}>
        {cancelLabel}
      </Button>
      <Button color={destructive ? 'error' : 'primary'} onClick={onConfirm} disabled={loading}>
        {loading ? 'Working…' : confirmLabel}
      </Button>
    </DialogActions>
  </Dialog>
);

export { ConfirmDialog };
