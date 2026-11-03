import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import { EmissionTabView } from '../../scopeOne/components/EmissionTabView';
import { InputCell, EyeButton, SelectCell } from '../../scopeOne/components/cells';
import { fmtValue, nameOf, sameId } from '../../scopeOne/components/cellUtils';
import { NameDialog } from '../../scopeOne/components/NameDialog';
import { descriptionColumn, tagColumn, useTagDialog } from '../../scopeOne/components/tabParts';
import { useEmissionTab } from '../../scopeOne/hooks/useEmissionTab';
import { useTabDropdown } from '../../scopeOne/hooks/useTabDropdown';
import { EmissionFactorDialog } from '../components/EmissionFactorDialog';
import { EmissionFactorFormDialog } from '../components/EmissionFactorFormDialog';
import {
  EQUIPMENT_TIP,
  MARKET_COLUMNS,
  MARKET_TIP_STEAM,
  QUANTITY_TIP,
  UOM_TIP,
  toNumberOrNull,
} from '../scopeTwoData';

const YES_NO = [
  { id: 'Yes', name: 'Yes' },
  { id: 'No', name: 'No' },
];

const template = () => ({
  tag: '',
  description: '',
  purchaseQty: '',
  uom: '',
  emissionMethod: '',
  streamData: '',
  co2: '',
  ch4: '',
  n2o: '',
  co2e: '',
  expression: '',
  factoryAvailable: '',
  steamEmissionFactorForm: '',
  equipmentType: '',
  customEquipmentName: '',
});

// Angular's isValidItem: tag, description, "direct line factors available", emission method, UOM.
const isValidRow = (r) =>
  String(r.tag ?? '').trim() !== '' &&
  String(r.description ?? '').trim() !== '' &&
  String(r.factoryAvailable ?? '') !== '' &&
  String(r.emissionMethod ?? '') !== '' &&
  String(r.uom ?? '').trim() !== '';

const canAdd = (rows) =>
  rows.length === 0 ||
  (isValidRow(rows[0]) && ['co2', 'ch4', 'n2o', 'co2e'].every((k) => rows[0][k] !== ''));

const NUMERIC = ['purchaseQty', 'co2', 'ch4', 'n2o', 'co2e'];

const safeJson = (raw, fallback) => {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

/** Scope 2 -> Steam (docs/GHG_setup/SCOPE_TWO_ANALYSIS.md). Port of SteamComponent. */
const SteamTab = ({ siteId }) => {
  const normalize = (payload) => {
    const out = { ...payload };
    NUMERIC.forEach((k) => {
      out[k] = toNumberOrNull(out[k]);
    });
    return out;
  };
  const ctx = useEmissionTab({ type: 'steam', siteId, template, isValidRow, normalize });
  const tag = useTagDialog(ctx, { showEnthalpy: true });

  const dropdownQ = useTabDropdown('Steam');
  const list = dropdownQ.data;
  const emissionMethods = useMemo(
    () => (list ?? []).filter((x) => x.type === 'Emission Method'),
    [list]
  );
  const uoms = useMemo(() => (list ?? []).filter((x) => x.type === 'UOM'), [list]);
  const equipmentTypes = useMemo(
    () => (list ?? []).filter((x) => x.type === 'Equipment Type'),
    [list]
  );

  // Default factors other rows can be copied from: the SITE-level rows (not plants') that already
  // carry stream data for the given answer ("Yes" / "No"), named by their description.
  const defaultFactors = (answer) => {
    const siteLevel = (ctx.data ?? []).find((p) => !p.plantId);
    return (siteLevel?.data ?? [])
      .filter((r) => r.streamData && r.factoryAvailable === answer)
      .map((r, i) => ({ id: i + 1, name: r.description, streamData: safeJson(r.streamData, '') }));
  };

  // Which pop-up is open: { kind: 'yes' | 'no' | 'equipment', ti, ri }.
  const [dialog, setDialog] = useState(null);
  const row = dialog ? ctx.tables[dialog.ti]?.rows[dialog.ri] : null;
  const openFactor = (ti, ri, answer) => {
    if (answer === 'Yes') {
      setDialog({ kind: 'yes', ti, ri });
    } else if (answer === 'No') {
      setDialog({ kind: 'no', ti, ri });
    }
  };
  const isCustomEquipment = (id) =>
    equipmentTypes.find((e) => sameId(e.id, id))?.name?.toLowerCase() === 'custom';

  const columns = (ti) => {
    const withEquipment = !!ctx.tables[ti]?.plantId;
    return [
      tagColumn({ ti, openTag: tag.open, fallback: 'Click to Edit', minWidth: 160 }),
      descriptionColumn({ ti, ctx, minWidth: 200 }),
      ...(withEquipment
        ? [
            {
              key: 'equipmentType',
              header: 'Equipment Type',
              tip: EQUIPMENT_TIP,
              align: 'center',
              minWidth: 190,
              view: (r, ri) => (
                <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <span>{r.customEquipmentName || nameOf(equipmentTypes, r.equipmentType)}</span>
                  {isCustomEquipment(r.equipmentType) && (
                    <EyeButton
                      title="Custom equipment name"
                      onClick={() => setDialog({ kind: 'equipment', ti, ri })}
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
                      onClick={() => setDialog({ kind: 'equipment', ti, ri })}
                    />
                  )}
                </Box>
              ),
            },
          ]
        : []),
      {
        key: 'purchaseQty',
        header: 'Purchased Quantity',
        tip: QUANTITY_TIP,
        align: 'center',
        minWidth: 170,
        view: (r) => <span>{fmtValue(r.purchaseQty)}</span>,
        edit: (r, ri) => (
          <InputCell
            type="number"
            value={r.purchaseQty}
            onChange={(v) => ctx.patchRow(ti, ri, { purchaseQty: v })}
          />
        ),
      },
      {
        key: 'uom',
        header: 'UOM',
        tip: UOM_TIP,
        align: 'center',
        minWidth: 140,
        view: (r) => <span>{nameOf(uoms, r.uom)}</span>,
        edit: (r, ri) => (
          <SelectCell
            options={uoms}
            value={r.uom}
            onChange={(id) => ctx.patchRow(ti, ri, { uom: id })}
            searchable
          />
        ),
      },
      {
        key: 'factoryAvailable',
        header: 'Direct Line Factors Available (Yes/No)',
        tip: [
          'If emission factors are provided by the steam supplier, select yes and enter the available emission factors.',
          'If factors are not available from supplier. Emission factors can be calculated based on the supplier side fuels used for generation and the efficiency of generation.',
        ],
        align: 'center',
        minWidth: 220,
        view: (r, ri) => (
          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span>{r.factoryAvailable}</span>
            {r.factoryAvailable && (
              <EyeButton
                title="View direct line factors"
                onClick={() => openFactor(ti, ri, r.factoryAvailable)}
              />
            )}
          </Box>
        ),
        edit: (r, ri) => (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <SelectCell
                options={YES_NO}
                value={r.factoryAvailable}
                onChange={(answer) => {
                  ctx.patchRow(ti, ri, { factoryAvailable: answer });
                  // Choosing an answer opens the matching form straight away.
                  openFactor(ti, ri, answer);
                }}
              />
            </Box>
            {r.factoryAvailable && (
              <EyeButton
                title="View direct line factors"
                onClick={() => openFactor(ti, ri, r.factoryAvailable)}
              />
            )}
          </Box>
        ),
      },
      {
        key: 'emissionMethod',
        header: 'Emission Method',
        align: 'center',
        minWidth: 190,
        view: (r) => <span>{nameOf(emissionMethods, r.emissionMethod)}</span>,
        edit: (r, ri) => (
          <SelectCell
            options={emissionMethods}
            value={r.emissionMethod}
            onChange={(id) => ctx.patchRow(ti, ri, { emissionMethod: id })}
            searchable
          />
        ),
      },
      ...MARKET_COLUMNS.map(([key, header], i) => ({
        key,
        header,
        tip: i === 0 ? MARKET_TIP_STEAM : undefined,
        align: 'center',
        minWidth: 170,
        view: (r) => <span>{r[key]}</span>,
        edit: (r, ri) => (
          <InputCell
            type="number"
            value={r[key]}
            onChange={(v) => ctx.patchRow(ti, ri, { [key]: v })}
          />
        ),
      })),
    ];
  };

  return (
    <>
      <EmissionTabView ctx={ctx} columns={columns} canAdd={canAdd} minWidth={1900} />
      {tag.element}

      {dialog?.kind === 'yes' && row && (
        <EmissionFactorDialog
          streamData={safeJson(row.streamData, '')}
          defaultFactors={defaultFactors('Yes')}
          onClose={() => setDialog(null)}
          onSubmit={(values) => {
            ctx.patchRow(dialog.ti, dialog.ri, { streamData: JSON.stringify(values) });
            setDialog(null);
          }}
        />
      )}
      {dialog?.kind === 'no' && row && (
        <EmissionFactorFormDialog
          streamData={safeJson(row.streamData, [])}
          uomName={nameOf(uoms, row.uom)}
          defaultFactors={defaultFactors('No')}
          onClose={() => setDialog(null)}
          onSubmit={(rows) => {
            ctx.patchRow(dialog.ti, dialog.ri, { streamData: JSON.stringify(rows) });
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

export default SteamTab;
