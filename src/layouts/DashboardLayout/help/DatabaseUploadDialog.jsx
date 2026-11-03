import { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import Typography from '@mui/material/Typography';
import { DialogHeader } from '@/components/common/DialogHeader/DialogHeader';
import { Dropdown } from '@/components/common/Dropdown/Dropdown';
import { DatabaseIcon, UploadIcon } from '@/components/icons';
import { helpService } from '@/services/helpService';
import { componentTokens } from '@/theme';

const t = componentTokens;

// label shown -> key the backend expects. The key "DEFRA_Statioanry" is the backend's own
// (misspelled) spelling and must be sent exactly like that. The backend also knows "EPA_Mobile",
// which Angular never offered and neither does this dialog.
const DATABASES = [
  { label: 'IPCC Stationary', key: 'IPCC_Stationary' },
  { label: 'DEFRA Stationary', key: 'DEFRA_Statioanry' },
  { label: 'EPA Stationary', key: 'EPA_Stationary' },
  { label: 'IPCC Mobile', key: 'IPCC_Mobile' },
];

/**
 * "Select Database To Upload" - Angular's DatabaseUploadDialogComponent (SUPER_ADMIN only): pick one
 * of the emission-factor databases and an Excel workbook, Upload -> `POST database/upload`, which
 * UPDATES that database's factors in place: a fuel that already exists is overwritten, a new fuel is
 * added (it is an upsert by fuel name, not a replace). Mount only while open.
 */
export const DatabaseUploadDialog = ({ onClose }) => {
  const fileRef = useRef(null);
  const [database, setDatabase] = useState('');
  const [file, setFile] = useState(null);

  const upload = useMutation({
    mutationFn: () => helpService.uploadDatabase(file, database),
    onSuccess: () => {
      toast.success('Database successfully uploaded');
      onClose();
    },
    onError: (e) => toast.error(e?.serverMessage || 'Failed to upload file. Please try again.'),
  });

  const submit = () => {
    if (!database) {
      toast.warning('Please select a Database!');
      return;
    }
    if (!file) {
      toast.warning('Please select a Database File!');
      return;
    }
    upload.mutate();
  };

  const selectedLabel = DATABASES.find((d) => d.key === database)?.label ?? 'Select Database';

  return (
    <Dialog open onClose={upload.isPending ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogHeader
        icon={<DatabaseIcon size={17} />}
        title="Update Database"
        subtitle="Update an emission-factor database from an Excel file"
      />
      <DialogContent sx={{ p: '18px 24px 6px !important' }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <Dropdown
            label="Database"
            width="100%"
            options={DATABASES.map((d) => d.label)}
            value={selectedLabel}
            onChange={(label) => setDatabase(DATABASES.find((d) => d.label === label)?.key ?? '')}
          />
          <Box>
            <input
              ref={fileRef}
              hidden
              type="file"
              // The backend reads the workbook as .xlsx (XSSF); an old .xls would be rejected.
              accept=".xlsx"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <Button
              type="button"
              variant="outlined"
              startIcon={<UploadIcon size={14} />}
              onClick={() => fileRef.current?.click()}
            >
              Select Database File
            </Button>
            <Typography
              sx={{
                mt: '8px',
                fontFamily: t.font.body,
                fontSize: 12,
                color: file ? t.text.body : t.text.faint,
                wordBreak: 'break-all',
              }}
            >
              {file ? file.name : 'No file selected'}
            </Typography>
          </Box>
          <Typography sx={{ fontFamily: t.font.body, fontSize: 11.5, color: t.semantic.errorText }}>
            Existing fuels of the selected database are overwritten and new ones are added.
            Recalculate afterwards for the new factors to reach the reports.
          </Typography>
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: '16px 24px 20px', gap: '8px' }}>
        <Button type="button" variant="outlined" onClick={onClose} disabled={upload.isPending}>
          Cancel
        </Button>
        <Button type="button" onClick={submit} disabled={upload.isPending}>
          {upload.isPending ? 'Please wait...' : 'Upload'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
