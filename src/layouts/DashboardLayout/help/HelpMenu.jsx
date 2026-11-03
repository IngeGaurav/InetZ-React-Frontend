import { useState } from 'react';
import { toast } from 'sonner';
import Box from '@mui/material/Box';
import ListItemIcon from '@mui/material/ListItemIcon';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { DatabaseIcon, DownloadIcon, FileIcon, HelpIcon } from '@/components/icons';
import { useAuth } from '@/hooks/useAuth';
import { helpService } from '@/services/helpService';
import { hasUserManagementAccess } from '@/utils/accessUtils';
import { componentTokens } from '@/theme';
import { DatabaseUploadDialog } from './DatabaseUploadDialog';
import { PdfViewerDialog } from './PdfViewerDialog';

const t = componentTokens;

const itemSx = { gap: '2px', fontFamily: t.font.body, fontSize: 12.5, minHeight: 36 };
const iconSx = { minWidth: 28, color: t.brand.orangeDeep };

/**
 * The top bar's "?" button and its menu - Angular's help overlay (docs/TOPBAR_ANALYSIS.md):
 *  - **Help Document** (everyone): opens the Help Manual PDF in a viewer dialog.
 *  - **Change Log Summary** (SUPER_ADMIN): downloads the audit / change-log workbook.
 *  - **Update Database** (SUPER_ADMIN): uploads an emission-factor database workbook.
 * Angular opens the panel on hover; here it opens on click (keyboard- and touch-friendly).
 * `buttonSx` styles the trigger like the other top-bar icon buttons.
 */
export const HelpMenu = ({ buttonSx }) => {
  const { user } = useAuth();
  const superAdmin = hasUserManagementAccess(user);
  const [anchor, setAnchor] = useState(null);
  const [dialog, setDialog] = useState(null); // null | 'pdf' | 'database'

  const open = (name) => {
    setAnchor(null);
    setDialog(name);
  };

  const downloadChangeLog = async () => {
    setAnchor(null);
    try {
      const blob = await helpService.getChangeLog();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'change_log.xlsx';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Could not download the change log.');
    }
  };

  return (
    <>
      <Box
        component="button"
        type="button"
        title="Help"
        aria-label="Help"
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={buttonSx}
      >
        <HelpIcon size={17} />
      </Box>

      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { mt: '8px', minWidth: 220, borderRadius: '10px' } } }}
      >
        <MenuItem onClick={() => open('pdf')} sx={itemSx}>
          <ListItemIcon sx={iconSx}>
            <FileIcon size={15} />
          </ListItemIcon>
          Help Document
        </MenuItem>
        {superAdmin && (
          <MenuItem onClick={downloadChangeLog} sx={itemSx}>
            <ListItemIcon sx={iconSx}>
              <DownloadIcon size={15} />
            </ListItemIcon>
            Change Log Summary
          </MenuItem>
        )}
        {superAdmin && (
          <MenuItem onClick={() => open('database')} sx={itemSx}>
            <ListItemIcon sx={iconSx}>
              <DatabaseIcon size={15} />
            </ListItemIcon>
            Update Database
          </MenuItem>
        )}
      </Menu>

      {dialog === 'pdf' && <PdfViewerDialog onClose={() => setDialog(null)} />}
      {dialog === 'database' && <DatabaseUploadDialog onClose={() => setDialog(null)} />}
    </>
  );
};
