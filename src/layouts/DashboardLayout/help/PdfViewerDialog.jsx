import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import Typography from '@mui/material/Typography';
import { DialogHeader } from '@/components/common/DialogHeader/DialogHeader';
import { DownloadIcon, ExternalLinkIcon, FileIcon } from '@/components/icons';
import { helpService } from '@/services/helpService';
import { componentTokens } from '@/theme';

const t = componentTokens;

/**
 * "Help Document" viewer — Angular's PdfDialogComponent: the Help Manual PDF fetched from
 * `general/help-pdf` and shown inline in a dialog (an iframe on a Blob URL). Extras over Angular:
 * loading / error + Retry states, "Open in new tab" and "Download". Mount only while open; the
 * Blob URL is revoked on unmount.
 */
export const PdfViewerDialog = ({ onClose }) => {
  const pdfQ = useQuery({
    queryKey: ['help', 'pdf'],
    queryFn: helpService.getHelpPdf,
    staleTime: 0,
    gcTime: 0, // the server sends it with no-cache; never keep a stale manual around
    refetchOnWindowFocus: false,
  });

  const url = useMemo(
    () =>
      pdfQ.data ? URL.createObjectURL(new Blob([pdfQ.data], { type: 'application/pdf' })) : null,
    [pdfQ.data]
  );
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);

  const download = () => {
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Help_Manual.pdf';
    a.click();
  };

  return (
    <Dialog open onClose={onClose} maxWidth="lg" fullWidth>
      <DialogHeader icon={<FileIcon size={17} />} title="Help Document" subtitle="User manual" />
      <DialogContent sx={{ p: '16px 24px 8px !important' }}>
        {pdfQ.isPending && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
            <CircularProgress size={28} aria-label="Loading the help document" />
          </Box>
        )}
        {pdfQ.isError && (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 1.5,
              py: 2,
            }}
          >
            <Typography sx={{ fontFamily: t.font.body, fontSize: 13, color: t.semantic.errorText }}>
              Could not load the help document.
            </Typography>
            <Button variant="outlined" onClick={() => pdfQ.refetch()}>
              Retry
            </Button>
          </Box>
        )}
        {url && (
          <Box
            component="iframe"
            src={url}
            title="Help Document"
            sx={{
              width: '100%',
              height: '70vh',
              border: `1px solid ${t.border.default}`,
              borderRadius: '10px',
              bgcolor: t.surface.card,
            }}
          />
        )}
      </DialogContent>
      <DialogActions sx={{ p: '12px 24px 20px', gap: '8px' }}>
        {url && (
          <>
            <Button
              variant="outlined"
              startIcon={<ExternalLinkIcon size={14} />}
              onClick={() => window.open(url, '_blank', 'noopener')}
            >
              Open in new tab
            </Button>
            <Button variant="outlined" startIcon={<DownloadIcon size={14} />} onClick={download}>
              Download
            </Button>
          </>
        )}
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
};
