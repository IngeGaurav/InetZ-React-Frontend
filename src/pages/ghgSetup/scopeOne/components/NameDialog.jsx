import { useState } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TextField from '@mui/material/TextField';
import { EditIcon } from '@/components/icons';
import { DialogHeader } from '@/components/common/DialogHeader/DialogHeader';

/**
 * Single-name dialog — port of Angular's CustomFuelDialogComponent, used for "Custom Equipment
 * Name" (stationary, plant level). Mount only while open. `onSubmit(name)`.
 */
export const NameDialog = ({ title, label, initial, onClose, onSubmit }) => {
  const [name, setName] = useState(initial ?? '');
  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogHeader icon={<EditIcon size={17} />} title={title} />
      <DialogContent sx={{ p: '18px 24px 6px !important' }}>
        <TextField
          autoFocus
          label={label}
          value={name}
          placeholder="Enter Name"
          onChange={(e) => setName(e.target.value)}
        />
      </DialogContent>
      <DialogActions sx={{ p: '16px 24px 20px', gap: '8px' }}>
        <Button type="button" variant="outlined" onClick={onClose}>
          Cancel
        </Button>
        <Button type="button" onClick={() => onSubmit(name)}>
          OK
        </Button>
      </DialogActions>
    </Dialog>
  );
};
