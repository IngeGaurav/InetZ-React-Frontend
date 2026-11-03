import { useState } from 'react';
import { DialogField, InputCell, TextView } from './cells';
import { fmtValue } from './cellUtils';
import { TagDialog } from './TagDialog';
import { COLUMN_TIPS, tagText } from '../scopeOneData';

// "Not empty" the way the tabs' Add / Save rules need it: '', null and undefined are all empty.
export const filled = (v) => v !== '' && v !== null && v !== undefined;

/**
 * Tag-picker dialog state shared by every tab: `open(ti, ri)` shows the dialog for that row,
 * `element` is the dialog to render. Submitting stores the tags as a JSON array string plus the
 * expression on the row (Angular's TagModalComponent result).
 */
export const useTagDialog = (ctx, { showEnthalpy = false } = {}) => {
  const [target, setTarget] = useState(null);
  const row = target ? ctx.tables[target.ti]?.rows[target.ri] : null;
  const element = row ? (
    <TagDialog
      tag={row.tag}
      expression={row.expression}
      showEnthalpy={showEnthalpy}
      onClose={() => setTarget(null)}
      onSubmit={({ tags, expression }) => {
        ctx.patchRow(target.ti, target.ri, { tag: JSON.stringify(tags), expression });
        setTarget(null);
      }}
    />
  ) : null;
  return { open: (ti, ri) => ctx.canWrite && setTarget({ ti, ri }), element };
};

/** ID/Tag column: view = expression or tag names; edit = a field that opens the tag dialog. */
export const tagColumn = ({ ti, openTag, fallback = '', width, minWidth }) => ({
  key: 'tag',
  header: 'ID/Tag',
  tip: COLUMN_TIPS.tag,
  width,
  minWidth,
  view: (row) => <TextView value={tagText(row)} fallback={fallback} />,
  edit: (row, ri) => (
    <DialogField
      text={tagText(row)}
      placeholder="Click to select tag"
      onClick={() => openTag(ti, ri)}
    />
  ),
});

/** Description column (free text). */
export const descriptionColumn = ({ ti, ctx, tip = COLUMN_TIPS.description, width }) => ({
  key: 'description',
  header: 'Description',
  tip,
  width,
  view: (row) => <TextView value={row.description} />,
  edit: (row, ri) => (
    <InputCell
      multiline
      value={row.description}
      onChange={(v) => ctx.patchRow(ti, ri, { description: v })}
    />
  ),
});

/** Numeric "Value" column, 2-decimal grouped display like Angular's `number:'1.2-2'` pipe. */
export const valueColumn = ({ ti, ctx, formatted = false, width }) => ({
  key: 'value',
  header: 'Value',
  tip: COLUMN_TIPS.value,
  align: 'center',
  width,
  view: (row) => <span>{formatted ? fmtValue(row.value) : row.value}</span>,
  edit: (row, ri) => (
    <InputCell
      type="number"
      value={row.value}
      onChange={(v) => ctx.patchRow(ti, ri, { value: v })}
    />
  ),
});
