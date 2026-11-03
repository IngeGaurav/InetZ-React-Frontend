import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { ConfirmDialog } from '@/components/common/ConfirmDialog/ConfirmDialog';
import { DatePicker } from '@/components/common/DatePicker/DatePicker';
import { ChevronDownIcon, DownloadIcon, UploadIcon } from '@/components/icons';
import { emissionsService } from '@/services/emissionsService';
import { queryKeys } from '@/constants/queryKeys';
import { componentTokens } from '@/theme';

const t = componentTokens;

const toYmd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// The template workbook key is spelled "Pocess" by the backend (DecarbUtil.EXCEL_FILE); the file
// name offered to the user is spelled correctly.
const TEMPLATES = {
  Mobile: { key: 'Mobile', file: 'Mobile Data Entry Sheet.xlsx' },
  Process: { key: 'Pocess', file: 'Process Emission Entry Sheet.xlsx' },
  Fugitive: { key: 'Fugitive', file: 'Fugitive Emission Entry Sheet.xlsx' },
};

/**
 * "Fetch Excel Data" button + menu (Fetch Excel Data / Template Download) — port of the overlay
 * panel on Angular's Mobile, Process and Fugitive tabs. Fetch asks for a date first ("Select a
 * date to upload your data", default = 1 Jan of the baseline year, max today), then opens the file picker and
 * uploads the sheet to `emissions/upload<kind>/<siteId>` with that date.
 * `kind`: 'Mobile' | 'Process' | 'Fugitive'. Hidden for sites the user cannot write to.
 */
export const ExcelMenu = ({ kind, siteId, type, canWrite }) => {
  const queryClient = useQueryClient();
  const fileRef = useRef(null);
  const [anchor, setAnchor] = useState(null);
  const [dateOpen, setDateOpen] = useState(false);
  const [date, setDate] = useState('');
  const [busy, setBusy] = useState(false);

  const runDateQ = useQuery({
    queryKey: queryKeys.ghgSetup.runDate(),
    queryFn: emissionsService.getRunDate,
    enabled: dateOpen,
    staleTime: 0,
  });
  const [seededFrom, setSeededFrom] = useState(null);
  if (dateOpen && runDateQ.data && seededFrom !== runDateQ.data) {
    setSeededFrom(runDateQ.data);
    const d = new Date(runDateQ.data);
    setDate(Number.isNaN(d.getTime()) ? toYmd(new Date()) : toYmd(d));
  }

  if (!canWrite) {
    return null;
  }

  const download = async () => {
    setAnchor(null);
    try {
      const blob = await emissionsService.downloadTemplate(TEMPLATES[kind].key);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = TEMPLATES[kind].file;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Could not download the template.');
    }
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow picking the same file again
    if (!file) {
      toast.warning('No file selected!');
      return;
    }
    setBusy(true);
    try {
      await emissionsService.uploadExcel(kind, siteId, file, date);
      toast.success('File uploaded successfully!');
      await queryClient.invalidateQueries({ queryKey: queryKeys.ghgSetup.emissions(type, siteId) });
    } catch {
      toast.error('Failed to upload file. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <input ref={fileRef} hidden type="file" accept=".xlsx, .xls" onChange={onFile} />
      <ButtonBase
        onClick={(e) => setAnchor(e.currentTarget)}
        disabled={busy}
        sx={{
          alignSelf: 'flex-start',
          height: 32,
          px: '14px',
          gap: '7px',
          borderRadius: '16px',
          border: `1px solid ${t.tint.orangeBorder}`,
          bgcolor: t.tint.orange,
          fontFamily: t.font.ui,
          fontSize: 12,
          fontWeight: 700,
          color: t.brand.orangeText,
          '&:hover': { bgcolor: t.chrome.tonalHover },
          '&.Mui-disabled': { opacity: 0.6 },
        }}
      >
        <UploadIcon size={14} />
        {busy ? 'Uploading…' : 'Fetch Excel Data'}
        <ChevronDownIcon size={13} />
      </ButtonBase>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        slotProps={{ paper: { sx: { mt: '6px', borderRadius: '10px', minWidth: 190 } } }}
      >
        <MenuItem
          onClick={() => {
            setAnchor(null);
            setDateOpen(true);
          }}
          sx={{ gap: '9px', fontFamily: t.font.body, fontSize: 12.5 }}
        >
          <UploadIcon size={14} />
          Fetch Excel Data
        </MenuItem>
        <MenuItem onClick={download} sx={{ gap: '9px', fontFamily: t.font.body, fontSize: 12.5 }}>
          <DownloadIcon size={14} />
          Template Download
        </MenuItem>
      </Menu>

      <ConfirmDialog
        open={dateOpen}
        title="Confirm Selection"
        message="Select a date to upload your data"
        confirmLabel="Done"
        cancelLabel="Cancel"
        onClose={() => setDateOpen(false)}
        onConfirm={() => {
          if (!date) {
            return;
          }
          setDateOpen(false);
          fileRef.current?.click();
        }}
      >
        <Box>
          <DatePicker
            label="Data date"
            value={date}
            onChange={setDate}
            max={toYmd(new Date())}
            clearable={false}
          />
        </Box>
      </ConfirmDialog>
    </>
  );
};
