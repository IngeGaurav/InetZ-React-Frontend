import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useDispatch } from 'react-redux';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { C, noto } from '@/pages/dashboard/emission/emissionTheme';
import { emissionsService } from '@/services/emissionsService';
import { queryKeys } from '@/constants/queryKeys';
import { markChangesDetected } from '@/redux/slices/recalcSlice';
import { componentTokens } from '@/theme';
import { EmissionTabView } from '../components/EmissionTabView';
import { ExcelMenu } from '../components/ExcelMenu';
import { InputCell, SelectCell } from '../components/cells';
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

const t = componentTokens;

const template = () => ({
  tag: '',
  description: '',
  fuelType: '',
  vehicleType: '',
  inputType: '',
  value: 0,
  unit: '',
  mileage: 0,
  uom: '',
  expression: '',
});

const REQUIRED = ['tag', 'description', 'fuelType', 'vehicleType', 'inputType', 'unit', 'uom'];
const isValidRow = (r) =>
  REQUIRED.every((k) => filled(r[k])) && filled(r.value) && filled(r.mileage);
const canAdd = (rows) => rows.length === 0 || isValidRow(rows[0]);

// Angular's convertSelectedKeysToStrings: these keys go to the backend as strings.
const STRING_KEYS = ['fuelType', 'vehicleType', 'inputType', 'value', 'unit', 'mileage', 'uom'];
const normalize = (payload) => {
  const out = { ...payload };
  STRING_KEYS.forEach((k) => {
    if (typeof out[k] === 'number') {
      out[k] = String(out[k]);
    }
  });
  return out;
};

// Blending row for a card: the site's own (no plant) or a plant's.
const findBlending = (list, siteId, plantId) =>
  (list ?? []).find((b) =>
    siteId && plantId
      ? sameId(b.siteId, siteId) && sameId(b.plantId, plantId)
      : sameId(b.siteId, siteId) && !b.plantId
  );

const pctInput = {
  width: 76,
  '& .MuiOutlinedInput-input': { py: '5px', fontSize: 12, textAlign: 'center' },
  '& input[type=number]': { MozAppearance: 'textfield' },
  '& input::-webkit-inner-spin-button, & input::-webkit-outer-spin-button': {
    WebkitAppearance: 'none',
    margin: 0,
  },
};

/**
 * "BioDiesel Blending, % / Ethanol Blending, %" for one site/plant card — saved on blur when a
 * value changed (POST general/blendingValues). Seeded from the blending list; remounted (keyed) when
 * that list refreshes.
 */
const BlendingFields = ({ table, blending, canWrite }) => {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const saved = findBlending(blending, table.siteId, table.plantId);
  const [bio, setBio] = useState(saved?.bioBlending ?? '');
  const [eth, setEth] = useState(saved?.ethanolBlending ?? '');

  const mutation = useMutation({
    mutationFn: emissionsService.saveBlending,
    onSuccess: async () => {
      toast.success('Data saved successfully');
      dispatch(markChangesDetected());
      await queryClient.invalidateQueries({ queryKey: queryKeys.ghgSetup.blending() });
    },
    onError: (e) => toast.error(e?.serverMessage || 'Something went wrong'),
  });

  const save = (next) => {
    if (!canWrite) {
      return;
    }
    mutation.mutate({
      bioBlending: next.bio ? next.bio : 0,
      ethanolBlending: next.eth ? next.eth : 0,
      // Angular reads these from the card's first row, so a card with no rows cannot save at all
      // (analysis B.10); the response's own ids are used here.
      siteId: table.siteId,
      plantId: table.plantId ? table.plantId : 0,
    });
  };

  const field = (label, value, setValue, key, savedValue) => (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
      <Typography sx={{ fontFamily: noto, fontSize: 11.5, fontWeight: 600, color: C.subtle }}>
        {label}
      </Typography>
      <TextField
        type="number"
        value={value}
        disabled={!canWrite}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => {
          // Only a real change is saved (Angular compares with the value at focus time).
          if (String(value) !== String(savedValue ?? '')) {
            save({ bio, eth, [key]: value });
          }
        }}
        sx={pctInput}
      />
    </Box>
  );

  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '14px',
        ml: '14px',
        pl: '14px',
        borderLeft: `1px solid ${t.border.divider}`,
        flexWrap: 'wrap',
      }}
    >
      {field('BioDiesel Blending, %', bio, setBio, 'bio', saved?.bioBlending)}
      {field('Ethanol Blending, %', eth, setEth, 'eth', saved?.ethanolBlending)}
    </Box>
  );
};

/** Scope 1 → Mobile (docs/GHG_setup/SCOPE_ONE_ANALYSIS.md). Port of MobileTabComponent. */
const MobileTab = ({ siteId }) => {
  const ctx = useEmissionTab({ type: 'mobile', siteId, template, isValidRow, normalize });
  const tag = useTagDialog(ctx);

  const dropdownQ = useTabDropdown('Mobile');
  const vehicleQ = useTabDropdown('Mobile', 'Vehicle Type');
  const byType = (type) => (dropdownQ.data ?? []).filter((x) => x.type === type);
  /* eslint-disable react-hooks/exhaustive-deps */
  const fuels = useMemo(() => byType('Fuel'), [dropdownQ.data]);
  const inputTypes = useMemo(() => byType('Input Type'), [dropdownQ.data]);
  const units = useMemo(() => byType('Input Type Unit'), [dropdownQ.data]);
  const mileageUnits = useMemo(() => byType('Mileage Unit'), [dropdownQ.data]);
  /* eslint-enable react-hooks/exhaustive-deps */
  const vehicleTypes = useMemo(
    () => (vehicleQ.data ?? []).filter((x) => x.type === 'Vehicle Type'),
    [vehicleQ.data]
  );

  useFuelMismatchWarning(ctx.data, dropdownQ.data ? fuels : null);

  const blendingQ = useQuery({
    queryKey: queryKeys.ghgSetup.blending(),
    queryFn: emissionsService.getBlending,
    enabled: !ctx.isLoading,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  // Options follow the ROW's own selection: vehicle types of the chosen fuel, units of the chosen
  // input type. (Angular keeps one shared list that the last dropdown anyone touched rewrites,
  // so another row can end up offering the wrong options — analysis B.11.)
  const vehicleOptions = (row) => {
    const fuel = fuels.find((f) => sameId(f.id, row.fuelType));
    return fuel ? vehicleTypes.filter((v) => v.vehicleFuel === fuel.name) : vehicleTypes;
  };
  const unitOptions = (row) => {
    const input = inputTypes.find((x) => sameId(x.id, row.inputType));
    return input ? units.filter((u) => u.parentType === input.name) : units;
  };

  const select = (ti, key, header, tip, optionsFor, viewOptions, extra = {}) => ({
    key,
    header,
    tip,
    align: 'center',
    view: (row) => <span>{nameOf(viewOptions, row[key])}</span>,
    edit: (row, ri) => (
      <SelectCell
        options={optionsFor(row)}
        value={row[key]}
        onChange={(id) => ctx.patchRow(ti, ri, { [key]: id, ...(extra.onPick?.(id) ?? {}) })}
        searchable
      />
    ),
  });

  const columns = (ti) => [
    tagColumn({ ti, openTag: tag.open, fallback: 'Click to Edit', width: 150 }),
    descriptionColumn({ ti, ctx, width: 190 }),
    select(
      ti,
      'fuelType',
      'Fuel',
      'Fuel list is populated based on fuels available for the selected vehicle type.',
      () => fuels,
      fuels
    ),
    select(
      ti,
      'vehicleType',
      'Vehicle Type',
      [
        'Select the most relevant vehicle type from the options available.',
        'Emission factors are set based on the type of vehicle and fuel.',
      ],
      vehicleOptions,
      vehicleTypes
    ),
    select(
      ti,
      'inputType',
      'Input Type',
      [
        'Gives the option to enter fuel consumption either in duty or flow unit.',
        'Also updates the UOM column based on selection.',
      ],
      () => inputTypes,
      inputTypes
    ),
    valueColumn({ ti, ctx }),
    select(
      ti,
      'unit',
      'Unit',
      [
        'Consumption and Distance based UOMs are available for selection.',
        'If relevant UOM is not available, conversion to predefined UOM can be made by using relevant conversion factors while entering tag.',
      ],
      unitOptions,
      units
    ),
    {
      key: 'mileage',
      header: 'Mileage',
      tip: [
        'The typically achieved vehicle mileage should be entered.',
        'This value is used to estimate consumption/distance depending on the input in “Input Type”.',
        'MIleage UOMs if not available, conversion to predefined UOM can be made by using relevant conversion factors while entering tag.',
      ],
      align: 'center',
      view: (row) => <span>{row.mileage}</span>,
      edit: (row, ri) => (
        <InputCell
          type="number"
          value={row.mileage}
          onChange={(v) => ctx.patchRow(ti, ri, { mileage: v })}
        />
      ),
    },
    select(ti, 'uom', 'Mileage Unit', 'Unit of Mileage.', () => mileageUnits, mileageUnits),
  ];

  return (
    <>
      <EmissionTabView
        ctx={ctx}
        columns={columns}
        canAdd={canAdd}
        minWidth={1100}
        renderTitleExtra={(table) => (
          <BlendingFields
            // Re-seed from the server value after each save.
            key={`${table.siteId}-${table.plantId}-${blendingQ.dataUpdatedAt}`}
            table={table}
            blending={blendingQ.data}
            canWrite={ctx.canWrite}
          />
        )}
      >
        <ExcelMenu kind="Mobile" type="mobile" siteId={siteId} canWrite={ctx.canWrite} />
      </EmissionTabView>
      {tag.element}
    </>
  );
};

export default MobileTab;
