import { useMemo, useState } from 'react';
import { CompositionDialog } from '../components/CompositionDialog';
import { EmissionTabView } from '../components/EmissionTabView';
import { ExcelMenu } from '../components/ExcelMenu';
import { DialogField, SelectCell } from '../components/cells';
import { nameOf } from '../components/cellUtils';
import {
  descriptionColumn,
  filled,
  tagColumn,
  useTagDialog,
  valueColumn,
} from '../components/tabParts';
import { useEmissionTab } from '../hooks/useEmissionTab';
import { useTabDropdown } from '../hooks/useTabDropdown';
import { LEAK_COMPONENTS } from '../scopeOneData';

const template = () => ({
  tag: '',
  description: '',
  composition: '',
  value: '',
  uom: '',
  expression: '',
  massFraction: '',
});

// Angular's isValidItem: tag, description, UOM and composition are required; value is not.
const isValidRow = (r) =>
  String(r.tag ?? '').trim() !== '' &&
  String(r.description ?? '').trim() !== '' &&
  String(r.uom ?? '').trim() !== '' &&
  String(r.composition ?? '').trim() !== '';

const canAdd = (rows) =>
  rows.length === 0 ||
  (filled(rows[0].tag) &&
    filled(rows[0].description) &&
    filled(rows[0].composition) &&
    filled(rows[0].value) &&
    filled(rows[0].uom));

const parseComposition = (raw) => {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

// The component names of a stored composition, as the cell shows them. (Angular shows the names of
// whichever row's composition was edited last, for every row — analysis B.9; here each row shows
// its own.)
const compositionNames = (raw) => (parseComposition(raw) ?? []).map((c) => c.name).join(', ');

/** Scope 1 → Process Emissions (docs/GHG_setup/SCOPE_ONE_ANALYSIS.md). Port of ProcessEmissionsComponent. */
const ProcessTab = ({ siteId }) => {
  const ctx = useEmissionTab({ type: 'process', siteId, template, isValidRow });
  const tag = useTagDialog(ctx);
  const dropdownQ = useTabDropdown('Process');
  const uomList = useMemo(
    () => (dropdownQ.data ?? []).filter((x) => x.type === 'UOM' && x.subType === 'UOM'),
    [dropdownQ.data]
  );
  const popupUomList = useMemo(
    () => (dropdownQ.data ?? []).filter((x) => x.type === 'UOM' && x.subType === 'Popup'),
    [dropdownQ.data]
  );

  const [target, setTarget] = useState(null);
  const row = target ? ctx.tables[target.ti]?.rows[target.ri] : null;

  const columns = (ti) => [
    tagColumn({ ti, openTag: tag.open, fallback: 'Click to Edit', width: '20%' }),
    descriptionColumn({ ti, ctx, width: '20%' }),
    {
      key: 'composition',
      header: 'Composition',
      tip: 'Only those stream which contain CH4, CO2 or N2O should be entered.',
      align: 'center',
      width: '20%',
      view: (r) => <span>{r.composition ? compositionNames(r.composition) : 'Click to Edit'}</span>,
      edit: (r, ri) => (
        <DialogField
          text={r.composition ? compositionNames(r.composition) : ''}
          placeholder="Click to enter composition"
          onClick={() => ctx.canWrite && setTarget({ ti, ri })}
        />
      ),
    },
    {
      key: 'uom',
      header: 'UOM',
      tip: 'If relevant UOM is not available, conversion to predefined UOM can be made by using relevant conversion factors while entering tag.',
      align: 'center',
      width: '20%',
      view: (r) => <span>{nameOf(uomList, r.uom)}</span>,
      edit: (r, ri) => (
        <SelectCell
          options={uomList}
          value={r.uom}
          onChange={(id) => ctx.patchRow(ti, ri, { uom: id })}
          searchable
        />
      ),
    },
    valueColumn({ ti, ctx, width: '10%' }),
  ];

  return (
    <>
      <EmissionTabView ctx={ctx} columns={columns} canAdd={canAdd} minWidth={820}>
        <ExcelMenu kind="Process" type="process" siteId={siteId} canWrite={ctx.canWrite} />
      </EmissionTabView>
      {tag.element}
      {row && (
        <CompositionDialog
          mode="leak"
          title="Enter Composition of Leak Stream"
          tooltip="1. Select if the composition is entered in mass/mole fraction. 2. Normalization of mass/mole fraction to 1 is not done. Hence, ensure that the total of composition is as close to 1 as possible."
          components={parseComposition(row.composition) ?? LEAK_COMPONENTS}
          uom={row.massFraction}
          uomList={popupUomList}
          onClose={() => setTarget(null)}
          onSubmit={({ components, uom }) => {
            ctx.patchRow(target.ti, target.ri, {
              composition: JSON.stringify(components),
              massFraction: uom,
            });
            setTarget(null);
          }}
        />
      )}
    </>
  );
};

export default ProcessTab;
