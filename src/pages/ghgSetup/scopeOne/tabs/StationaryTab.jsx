import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import { CompositionDialog } from '../components/CompositionDialog';
import { EmissionTabView } from '../components/EmissionTabView';
import { NameDialog } from '../components/NameDialog';
import { EyeButton, SelectCell } from '../components/cells';
import { nameOf, sameId } from '../components/cellUtils';
import {
  descriptionColumn,
  filled,
  tagColumn,
  useTagDialog,
  valueColumn,
} from '../components/tabParts';
import { useEmissionTab } from '../hooks/useEmissionTab';
import { useFuelMismatchWarning } from '../hooks/useFuelMismatchWarning';
import { useTabDropdown } from '../hooks/useTabDropdown';

const template = () => ({
  tag: '',
  description: '',
  fuelType: '',
  uom: '',
  consumptionType: '',
  value: 0,
  emissionFactor: '',
  expression: '',
  customFuelData: '',
  customFuel: '',
  equipmentType: '',
  massFraction: '',
  customEquipmentName: '',
});

// Angular's saveRow rule: tag, description, fuel, UOM and a value (consumption type is not checked).
const isValidRow = (r) =>
  filled(r.tag) && filled(r.description) && filled(r.fuelType) && filled(r.uom) && filled(r.value);

const canAdd = (rows) =>
  rows.length === 0 ||
  (filled(rows[0].tag) &&
    filled(rows[0].description) &&
    filled(rows[0].fuelType) &&
    filled(rows[0].consumptionType) &&
    filled(rows[0].uom) &&
    filled(rows[0].value));

const normalize = (payload) => ({
  ...payload,
  value: payload.value === '' ? null : Number(payload.value),
});

const FUEL_TOOLTIP =
  '1. Once entered with a given fuel name, the fuel will be available for selection in future entries. 2. Select if the composition is entered in mass/mole fraction. 3. Normalization of mass/mole fraction to 1 is not done. Hence, ensure that the total of composition is as close to 1 as possible.';

const safeParse = (raw) => {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

/** Scope 1 → Stationary (docs/GHG_setup/SCOPE_ONE_ANALYSIS.md). Port of StationaryComponent. */
const StationaryTab = ({ siteId }) => {
  const ctx = useEmissionTab({
    type: 'stationary',
    siteId,
    template,
    isValidRow,
    normalize,
  });
  const tag = useTagDialog(ctx);
  const dropdownQ = useTabDropdown('Stationary');
  const list = dropdownQ.data;
  const fuels = useMemo(() => (list ?? []).filter((x) => x.type === 'Fuel'), [list]);
  const equipmentTypes = useMemo(
    () => (list ?? []).filter((x) => x.type === 'Equipment Type'),
    [list]
  );
  const consumptionTypes = useMemo(
    () => (list ?? []).filter((x) => x.type === 'Consumption Type'),
    [list]
  );
  // UOMs for the table (not the pop-up's): all, or only those of the row's consumption type.
  const uoms = useMemo(
    () =>
      (list ?? []).filter(
        (x) => x.type === 'UOM' && x.subType === 'UOM' && x.parentType !== 'Popup'
      ),
    [list]
  );
  const popupUoms = useMemo(
    () => (list ?? []).filter((x) => x.type === 'UOM' && x.parentType === 'Popup'),
    [list]
  );

  useFuelMismatchWarning(ctx.data, list ? fuels : null);

  const isCustomFuel = (id) => {
    const fuel = fuels.find((f) => sameId(f.id, id));
    return !!fuel && (fuel.name?.toLowerCase() === 'custom' || fuel.dropdownType === 'custom');
  };
  const isCustomEquipment = (id) =>
    equipmentTypes.find((e) => sameId(e.id, id))?.name?.toLowerCase() === 'custom';

  // Which dialog is open: { kind: 'fuel' | 'equipment', ti, ri }.
  const [dialog, setDialog] = useState(null);
  const row = dialog ? ctx.tables[dialog.ti]?.rows[dialog.ri] : null;
  const openFuel = (ti, ri) => setDialog({ kind: 'fuel', ti, ri });
  const openEquipment = (ti, ri) => setDialog({ kind: 'equipment', ti, ri });

  const uomOptions = (r) => {
    const c = r.consumptionType;
    return c ? uoms.filter((u) => u.parentType === c) : uoms;
  };

  const columns = (ti) => {
    const withEquipment = !!ctx.tables[ti]?.plantId;
    return [
      tagColumn({ ti, openTag: tag.open, fallback: '—', width: withEquipment ? '10%' : '20%' }),
      descriptionColumn({ ti, ctx, width: '15%' }),
      ...(withEquipment
        ? [
            {
              key: 'equipmentType',
              header: 'Equipment Type',
              tip: 'If required type of equipment is not available in drop-down, select custom and enter the equipment name.',
              align: 'center',
              width: '10%',
              view: (r, ri) => (
                <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <span>{r.customEquipmentName || nameOf(equipmentTypes, r.equipmentType)}</span>
                  {isCustomEquipment(r.equipmentType) && (
                    <EyeButton
                      title="Custom equipment name"
                      onClick={() => openEquipment(ti, ri)}
                    />
                  )}
                </Box>
              ),
              edit: (r, ri) => (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <SelectCell
                      options={equipmentTypes}
                      value={r.equipmentType}
                      onChange={(id) => ctx.patchRow(ti, ri, { equipmentType: id })}
                      searchable
                    />
                  </Box>
                  {isCustomEquipment(r.equipmentType) && (
                    <EyeButton
                      title="Custom equipment name"
                      onClick={() => openEquipment(ti, ri)}
                    />
                  )}
                </Box>
              ),
            },
          ]
        : []),
      {
        key: 'fuelType',
        header: 'Fuel',
        tip: [
          'Fuel list is populated based on fuels available in selected Emission Factor Database.',
          'If custom fuel is selected, enter the fuel composition in user form.',
          'All streams that undergo combustion and emit GHG (flaring) to atmosphere shall be included.',
          'Custom fuel option can be chosen for such streams and composition defined.',
        ],
        align: 'center',
        width: '18.5%',
        view: (r, ri) => (
          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span>
              {isCustomFuel(r.fuelType) && r.customFuel ? r.customFuel : nameOf(fuels, r.fuelType)}
            </span>
            {isCustomFuel(r.fuelType) && (
              <EyeButton title="Custom fuel composition" onClick={() => openFuel(ti, ri)} />
            )}
          </Box>
        ),
        edit: (r, ri) => (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <SelectCell
                options={fuels}
                value={r.fuelType}
                searchable
                onChange={(id) => {
                  if (isCustomFuel(id)) {
                    ctx.patchRow(ti, ri, { fuelType: id });
                    // Choosing a custom fuel opens the composition form straight away.
                    openFuel(ti, ri);
                  } else {
                    // Leaving "custom" drops its name/composition (Angular keeps them, and the
                    // old custom name keeps showing in place of the new fuel — analysis B.13).
                    ctx.patchRow(ti, ri, {
                      fuelType: id,
                      customFuel: '',
                      customFuelData: '',
                      massFraction: '',
                    });
                  }
                }}
              />
            </Box>
            {isCustomFuel(r.fuelType) && (
              <EyeButton title="Custom fuel composition" onClick={() => openFuel(ti, ri)} />
            )}
          </Box>
        ),
      },
      {
        key: 'consumptionType',
        header: 'Consumption Type',
        tip: [
          'Gives the option to enter fuel consumption either in duty or flow unit.',
          'Based on selection, relevant emission factors are used for estimating GHG emissions.',
          'Also updates the UOM column based on selection.',
        ],
        align: 'center',
        width: '10%',
        view: (r) => <span>{r.consumptionType}</span>,
        edit: (r, ri) => (
          <SelectCell
            options={consumptionTypes.map((c) => ({ id: c.name, name: c.name }))}
            value={r.consumptionType}
            onChange={(name) => ctx.patchRow(ti, ri, { consumptionType: name })}
          />
        ),
      },
      {
        key: 'uom',
        header: 'UOM',
        tip: [
          'Flow and duty based UOMs are available for selection in future entries.',
          'If relevant UOM is not available, conversion to predefined UOM can be made by using relevant conversion factors while entering tag.',
        ],
        align: 'center',
        width: '10%',
        view: (r) => <span>{nameOf(uoms, r.uom)}</span>,
        edit: (r, ri) => (
          <SelectCell
            options={uomOptions(r)}
            value={r.uom}
            onChange={(id) => ctx.patchRow(ti, ri, { uom: id })}
            searchable
          />
        ),
      },
      valueColumn({ ti, ctx, formatted: true, width: '10%' }),
    ];
  };

  const selectedFuel = row ? fuels.find((f) => sameId(f.id, row.fuelType)) : null;

  return (
    <>
      <EmissionTabView ctx={ctx} columns={columns} canAdd={canAdd} minWidth={900} />
      {tag.element}

      {dialog?.kind === 'fuel' && row && (
        <CompositionDialog
          mode="fuel"
          title="Enter Fuel Name"
          tooltip={FUEL_TOOLTIP}
          components={safeParse(row.customFuelData)}
          // Angular overwrites the saved name with the fuel's own name ("Custom") every time the
          // dialog opens; the saved name is kept here (analysis B.13).
          customFuel={row.customFuel || selectedFuel?.name || ''}
          uom={row.massFraction}
          uomList={popupUoms}
          onClose={() => setDialog(null)}
          onSubmit={({ components, uom, customFuel }) => {
            ctx.patchRow(dialog.ti, dialog.ri, {
              customFuelData: JSON.stringify(components),
              customFuel,
              massFraction: uom,
            });
            setDialog(null);
          }}
        />
      )}
      {dialog?.kind === 'equipment' && row && (
        <NameDialog
          title="Custom Equipment Name"
          label="Custom Equipment Name"
          initial={row.customEquipmentName}
          onClose={() => setDialog(null)}
          onSubmit={(name) => {
            ctx.patchRow(dialog.ti, dialog.ri, { customEquipmentName: name });
            setDialog(null);
          }}
        />
      )}
    </>
  );
};

export default StationaryTab;
