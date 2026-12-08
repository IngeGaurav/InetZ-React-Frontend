import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import { FileIcon } from '@/components/icons';
import { DialogHeader } from '@/components/common/DialogHeader/DialogHeader';
import { SummaryStep } from './SummaryStep';

/**
 * "View Report" dialog — read-only Selection Summary (SummaryStep), shown on demand instead of
 * being a permanent step on the wizard page. Reuses the common DialogHeader rather than a
 * bespoke header, same as the other feature dialogs (e.g. CompositionDialog).
 */
export const ReportDialog = ({ open, onClose, ...summaryProps }) => (
  <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
    <DialogHeader
      icon={<FileIcon size={17} />}
      title="Benchmarking Report"
      subtitle="Read-only recap of your selections"
    />
    <DialogContent sx={{ p: '18px 24px' }}>
      <SummaryStep {...summaryProps} />
    </DialogContent>
    <DialogActions sx={{ p: '16px 24px 20px' }}>
      <Button variant="outlined" onClick={onClose}>
        Close
      </Button>
    </DialogActions>
  </Dialog>
);
