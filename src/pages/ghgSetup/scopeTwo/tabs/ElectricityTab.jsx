import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Box from '@mui/material/Box';
import { queryKeys } from '@/constants/queryKeys';
import { emissionsService } from '@/services/emissionsService';
import { ghgSetupService } from '@/services/ghgSetupService';
import { reportService } from '@/services/reportService';
import { EmissionTabView } from '../../scopeOne/components/EmissionTabView';
import { InputCell, EyeButton, SelectCell, TextView } from '../../scopeOne/components/cells';
import { fmtValue, nameOf, sameId } from '../../scopeOne/components/cellUtils';
import { NameDialog } from '../../scopeOne/components/NameDialog';
import { descriptionColumn, tagColumn, useTagDialog } from '../../scopeOne/components/tabParts';
import { useEmissionTab } from '../../scopeOne/hooks/useEmissionTab';
import { useTabDropdown } from '../../scopeOne/hooks/useTabDropdown';
import {
  EQUIPMENT_TIP,
  MARKET_COLUMNS,
  MARKET_TIP_ELECTRICITY,
  QUANTITY_TIP,
  UOM_TIP,
  toNumberOrNull,
} from '../scopeTwoData';

// Angular's saveRow rule: tag, description, country, UOM and emission method.
const isValidRow = (r) =>
  !!r.tag && !!r.description && !!r.country && !!r.uom && !!r.emissionMethod;

// Angular's canAddRow: the top row must be complete INCLUDING the four market factors (a null from
// the server counts as filled, an untouched '' does not).
const canAdd = (rows) =>
  rows.length === 0 ||
  (isValidRow(rows[0]) && ['co2', 'ch4', 'n2o', 'co2e'].every((k) => rows[0][k] !== ''));

const NUMERIC = ['purchaseQty', 'co2', 'ch4', 'n2o', 'co2e'];

/** Scope 2 -> Electricity (docs/GHG_setup/SCOPE_TWO_ANALYSIS.md). Port of ElectricityComponent. */
const ElectricityTab = ({ siteId }) => {
  const orgQ = useQuery({
    queryKey: queryKeys.report.organisation(),
    queryFn: reportService.getOrganisation,
    staleTime: 60 * 1000,
  });
  const countriesQ = useQuery({
    queryKey: queryKeys.ghgSetup.dropdown('Country'),
    queryFn: () => ghgSetupService.getDropdown('Country'),
    staleTime: 5 * 60 * 1000,
  });
  const gridsQ = useQuery({
    queryKey: queryKeys.ghgSetup.countryStates(),
    queryFn: emissionsService.getCountryStates,
    staleTime: 5 * 60 * 1000,
  });
  const dropdownQ = useTabDropdown('Electricity');

  const countries = useMemo(
    () => (countriesQ.data ?? []).filter((x) => x.type === 'Country'),
    [countriesQ.data]
  );
  const grids = useMemo(() => gridsQ.data ?? [], [gridsQ.data]);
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

  // The grids a country offers (rows of `state_emission_factor` for that country's NAME).
  const gridOptions = (countryId) => {
    const name = nameOf(countries, countryId);
    return grids.filter((g) => g.country === name).map((g) => ({ id: g.state, name: g.state }));
  };

  // New rows: the site's table starts from the organisation's country; a plant's table copies the
  // country / grid of the site table's last row (Angular's addRow).
  const template = (ti, tables) => {
    const isPlant = !!tables[ti]?.plantId;
    const siteRows = tables.find((t) => !t.plantId)?.rows ?? [];
    const last = siteRows[siteRows.length - 1];
    const orgCountry = orgQ.data?.county !== undefined ? String(orgQ.data.county) : '';
    return {
      tag: '',
      description: '',
      country: isPlant ? (last?.country ?? orgCountry) : orgCountry,
      purchaseQty: '',
      uom: '',
      emissionMethod: '',
      co2: '',
      ch4: '',
      n2o: '',
      co2e: '',
      expression: '',
      equipmentType: '',
      state: isPlant ? (last?.state ?? '') : '',
      customEquipmentName: '',
    };
  };

  const normalize = (payload) => {
    const out = { ...payload };
    NUMERIC.forEach((k) => {
      out[k] = toNumberOrNull(out[k]);
    });
    // A country without grids has no grid (Angular clears it before saving).
    if (gridOptions(out.country).length === 0) {
      out.state = '';
    }
    return out;
  };

  const ctx = useEmissionTab({ type: 'electricity', siteId, template, isValidRow, normalize });
  const tag = useTagDialog(ctx);

  const [equipmentTarget, setEquipmentTarget] = useState(null);
  const equipmentRow = equipmentTarget
    ? ctx.tables[equipmentTarget.ti]?.rows[equipmentTarget.ri]
    : null;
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
                      onClick={() => setEquipmentTarget({ ti, ri })}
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
                      onClick={() => setEquipmentTarget({ ti, ri })}
                    />
                  )}
                </Box>
              ),
            },
          ]
        : []),
      {
        key: 'country',
        header: 'Country',
        tip: [
          'Location based emission factors are selected based on the country in which the organization/site is located.',
          'Country chosen during setup will be selected by default. User can select different country from drop-down list.',
        ],
        align: 'center',
        minWidth: 190,
        view: (r) => <span>{nameOf(countries, r.country)}</span>,
        edit: (r, ri) => (
          <SelectCell
            options={countries}
            value={r.country}
            // Changing the country clears the grid (it belongs to the old country).
            onChange={(id) => ctx.patchRow(ti, ri, { country: id, state: '' })}
            searchable
          />
        ),
      },
      {
        key: 'state',
        header: 'Grid',
        tip: 'If USA, Canada or Australia is selected, electricity grid related factors are available for selection.',
        align: 'center',
        minWidth: 190,
        view: (r) => <TextView value={r.state} />,
        edit: (r, ri) => (
          <SelectCell
            options={gridOptions(r.country)}
            value={r.state}
            onChange={(id) => ctx.patchRow(ti, ri, { state: id })}
            placeholder={
              gridOptions(r.country).length ? 'Select an option' : 'No grids for this country'
            }
            disabled={gridOptions(r.country).length === 0}
            searchable
          />
        ),
      },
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
        // One shared explanation for the four market-based columns, shown on the first.
        tip: i === 0 ? MARKET_TIP_ELECTRICITY : undefined,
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
      {equipmentRow && (
        <NameDialog
          title="Custom Equipment Name"
          label="Custom Equipment Name"
          initial={equipmentRow.customEquipmentName}
          onClose={() => setEquipmentTarget(null)}
          onSubmit={(name) => {
            ctx.patchRow(equipmentTarget.ti, equipmentTarget.ri, { customEquipmentName: name });
            setEquipmentTarget(null);
          }}
        />
      )}
    </>
  );
};

export default ElectricityTab;
