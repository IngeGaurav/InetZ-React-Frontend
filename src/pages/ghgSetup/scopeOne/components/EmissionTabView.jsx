import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import { ConfirmDialog } from '@/components/common/ConfirmDialog/ConfirmDialog';
import { C, noto } from '@/pages/dashboard/emission/emissionTheme';
import { EmissionTable } from './EmissionTable';

// "Site" for the site's own table, "Site – Plant" for a plant's (Angular's table titles).
const titleOf = (table) =>
  table.plantId === 0 || table.plantId === null || table.plantId === undefined
    ? table.site
    : `${table.site} – ${table.plant}`;

/**
 * Renders one tab's cards from `useEmissionTab`'s state: loading / error states, one
 * <EmissionTable> per site/plant, and the delete confirmation. `canAdd(rows)` is the tab's rule for
 * enabling "Add" (Angular: the top row must be complete). `renderHeader(table)` adds per-card
 * controls beside the title (mobile blending %).
 */
export const EmissionTabView = ({ ctx, columns, canAdd, minWidth, renderTitleExtra, children }) => {
  if (ctx.isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress size={26} aria-label="Loading" />
      </Box>
    );
  }
  if (ctx.isError) {
    return (
      <Box
        sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1.5, py: 2 }}
      >
        <Typography sx={{ fontFamily: noto, fontSize: 13, color: C.errorText }}>
          Could not load the data for this site.
        </Typography>
        <Button variant="outlined" onClick={ctx.refetch}>
          Retry
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {children}
      {ctx.tables.map((table, ti) => (
        <EmissionTable
          key={`${table.plantId}-${table.plant}`}
          title={titleOf(table)}
          titleExtra={renderTitleExtra?.(table)}
          columns={columns(ti)}
          rows={table.rows}
          canWrite={ctx.canWrite}
          canAdd={canAdd(table.rows)}
          onAdd={() => ctx.addRow(ti)}
          onEdit={(ri) => ctx.startEdit(ti, ri)}
          onSave={(ri) => ctx.saveRow(ti, ri)}
          onDelete={(ri) => ctx.requestDelete(ti, ri)}
          isSaving={ctx.isSaving}
          minWidth={minWidth}
        />
      ))}
      <ConfirmDialog
        {...ctx.deleteDialog}
        title="Delete entry?"
        message="Are you sure you want to delete?"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
      />
    </Box>
  );
};
