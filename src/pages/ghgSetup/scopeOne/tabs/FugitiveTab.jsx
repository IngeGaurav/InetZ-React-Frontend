import { useMemo } from 'react';
import { EmissionTabView } from '../components/EmissionTabView';
import { ExcelMenu } from '../components/ExcelMenu';
import { SelectCell } from '../components/cells';
import { nameOf } from '../components/cellUtils';
import { filled, tagColumn, useTagDialog } from '../components/tabParts';
import { useEmissionTab } from '../hooks/useEmissionTab';
import { useTabDropdown } from '../hooks/useTabDropdown';

const template = () => ({
  tag: '',
  equipmentType: '',
  gasType: '',
  inventoryChangeKg: '',
  newCapacityKg: '',
  newRechargedKg: '',
  oldCapacityKg: '',
  oldRechargedKg: '',
  demobbedCapacity: '',
  demobbedRecovered: '',
  operationMonth: '',
  method: '',
  expression: '',
});

// Angular's isValidEquipment: tag, equipment type and gas type.
const isValidRow = (r) =>
  String(r.tag ?? '').trim() !== '' && filled(r.equipmentType) && filled(r.gasType);

const canAdd = (rows) =>
  rows.length === 0 || (filled(rows[0].tag) && filled(rows[0].equipmentType));

const NEW_TIP = [
  'Enter this data if a new equipment is installed during the period under consideration.',
  'Enter the name-plate capacity under Capacity.',
  'Enter the refrigerant recharged quantity under Recharged.',
  'This value is automatically updated from Historian, excel or other selected sources. Value is only to be entered in case daily/regular records of the emission source are not documented in an online format.',
];

const EXISTING_TIP = [
  'Enter the name-plate capacity or operating capacity under Capacity.',
  'Enter the refrigerant recharged quantity under Recharged.',
  'This value is automatically updated from Historian, excel or other selected sources. Value is only to be entered in case daily/regular records of the emission source are not documented in an online format.',
];

const DEMOBBED_TIP = [
  'Enter the name-plate capacity or operating capacity under Capacity.',
  'Enter the refrigerant quantity recovered from equipment under Recovered.',
  'This value is automatically updated from Historian, excel or other selected sources. Value is only to be entered in case daily/regular records of the emission source are not documented in an online format.',
];

// Read-only numeric cell: in Angular every one of these cells has its editor commented out, so the
// values only arrive from the Excel upload / historian tags, never from this table (analysis B.7).
const readOnly = (key, header, tip) => ({
  key,
  header,
  tip,
  align: 'center',
  minWidth: 150,
  view: (row) => <span>{row[key]}</span>,
});

/** Scope 1 → Fugitive Emissions (docs/GHG_setup/SCOPE_ONE_ANALYSIS.md). Port of FugitiveEmissionsComponent. */
const FugitiveTab = ({ siteId }) => {
  const ctx = useEmissionTab({ type: 'fugitive', siteId, template, isValidRow });
  const tag = useTagDialog(ctx);
  const dropdownQ = useTabDropdown('Fugitive');
  const byType = (type) => (dropdownQ.data ?? []).filter((x) => x.type === type);
  const equipmentType = useMemo(() => byType('Equipment Type'), [dropdownQ.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const gasType = useMemo(() => byType('Gas Type'), [dropdownQ.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const method = useMemo(() => byType('Method'), [dropdownQ.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const select = (ti, key, header, options, tip, extra = {}) => ({
    key,
    header,
    tip,
    align: 'center',
    view: (row) => <span>{nameOf(options, row[key])}</span>,
    edit: (row, ri) => (
      <SelectCell
        options={options}
        value={row[key]}
        onChange={(id) => ctx.patchRow(ti, ri, { [key]: id })}
        searchable
      />
    ),
    ...extra,
  });

  const columns = (ti) => [
    tagColumn({ ti, openTag: tag.open, fallback: 'Click to Edit', minWidth: 170 }),
    select(
      ti,
      'equipmentType',
      'Equipment Type',
      equipmentType,
      [
        'Select from a predefined list of equipment types.',
        'The equipment type is used for selecting the correct equipment related emission factors and efficiencies if screening method is selected.',
      ],
      { minWidth: 200 }
    ),
    select(
      ti,
      'gasType',
      'Gas Type',
      gasType,
      [
        'HFCs and PFCs list is populated based on latest available database.',
        'Refrigerants like Ammonia, propanol are not available and should not be included in GHG inventory.',
      ],
      { minWidth: 150 }
    ),
    readOnly('newCapacityKg', 'New Capacity, kg', NEW_TIP),
    readOnly('newRechargedKg', 'New Recharged, kg'),
    // Angular's second header row labels this pair "Recharged, Capacity" over data that is
    // (capacity, recharged) — mislabelled there; labelled by the data here (analysis B.6).
    readOnly('oldCapacityKg', 'Existing Capacity, kg', EXISTING_TIP),
    readOnly('oldRechargedKg', 'Existing Recharged, kg'),
    readOnly('demobbedCapacity', 'Demobbed Capacity, kg', DEMOBBED_TIP),
    readOnly('demobbedRecovered', 'Demobbed Recovered, kg'),
    {
      key: 'inventoryChangeKg',
      header: 'Inventory Change, kg',
      tip: [
        'Enter the inventory/stock of refrigerant available at site.',
        'This inventory is not same as the equipment inventory.',
        'This value is automatically updated from Historian, excel or other selected sources. Value is only to be entered in case daily/regular records of the emission source are not documented in an online format.',
      ],
      align: 'center',
      view: (row) => <span>{row.inventoryChangeKg}</span>,
    },
    {
      key: 'operationMonth',
      header: 'Operating Months',
      tip: [
        'Enter the number of months the equipment is in service during the period under consideration.',
        'This value is automatically updated from Historian, excel or other selected sources. Value is only to be entered in case daily/regular records of the emission source are not documented in an online format.',
      ],
      align: 'center',
      view: (row) => <span>{row.operationMonth}</span>,
    },
    select(
      ti,
      'method',
      'Method',
      method,
      [
        'Select the appropriate HFC/PFC emission estimation method from one of the below.',
        'Mass Balance: Emission estimation based on total inventory of refrigerants. For companies that have contractors maintain equipment',
        'Screening: A preliminary method to estimate emissions. Use only if fugitive emissions are relatively small.',
        'Sales: Based on purchase records and service records. For companies that maintain their own refrigerant equipment.',
      ],
      { minWidth: 150 }
    ),
  ];

  return (
    <>
      <EmissionTabView ctx={ctx} columns={columns} canAdd={canAdd} minWidth={1700}>
        <ExcelMenu kind="Fugitive" type="fugitive" siteId={siteId} canWrite={ctx.canWrite} />
      </EmissionTabView>
      {tag.element}
    </>
  );
};

export default FugitiveTab;
