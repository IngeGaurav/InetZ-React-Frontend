import { useMemo } from 'react';
import { EmissionTabView } from '../components/EmissionTabView';
import { SelectCell } from '../components/cells';
import { nameOf } from '../components/cellUtils';
import { descriptionColumn, tagColumn, useTagDialog, valueColumn } from '../components/tabParts';
import { useEmissionTab } from '../hooks/useEmissionTab';
import { useTabDropdown } from '../hooks/useTabDropdown';

const template = () => ({ tag: '', description: '', uom: '', value: '', expression: '' });

// Angular's isValidItem: tag, description and UOM are required; value is not.
const isValidRow = (r) =>
  String(r.tag ?? '').trim() !== '' &&
  String(r.description ?? '').trim() !== '' &&
  String(r.uom ?? '').trim() !== '';

/** Scope 1 → Production (docs/GHG_setup/SCOPE_ONE_ANALYSIS.md A.5). Port of ProductionComponent. */
const ProductionTab = ({ siteId }) => {
  const ctx = useEmissionTab({ type: 'production', siteId, template, isValidRow });
  const tag = useTagDialog(ctx);
  const dropdownQ = useTabDropdown('Production');
  const uomList = useMemo(
    () => (dropdownQ.data ?? []).filter((x) => x.type === 'UOM'),
    [dropdownQ.data]
  );

  const columns = (ti) => [
    tagColumn({ ti, openTag: tag.open, fallback: 'Click to Edit', width: '30%' }),
    descriptionColumn({
      ti,
      ctx,
      width: '30%',
      tip: 'Enter the description of product.',
    }),
    {
      key: 'uom',
      header: 'UOM',
      tip: 'If relevant UOM is not available, conversion to predefined UOM can be made by using relevant conversion factors while entering tag.',
      align: 'center',
      width: '15%',
      view: (row) => <span>{nameOf(uomList, row.uom)}</span>,
      edit: (row, ri) => (
        <SelectCell
          options={uomList}
          value={row.uom}
          onChange={(id) => ctx.patchRow(ti, ri, { uom: id })}
          searchable
        />
      ),
    },
    valueColumn({ ti, ctx, formatted: true, width: '15%' }),
  ];

  return (
    <>
      <EmissionTabView ctx={ctx} columns={columns} canAdd={() => true} minWidth={720} />
      {tag.element}
    </>
  );
};

export default ProductionTab;
