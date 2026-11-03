// Help texts + shared constants for the Scope 2 tabs (docs/GHG_setup/SCOPE_TWO_ANALYSIS.md) —
// Angular's tooltips, verbatim.

export const TAB_TIPS = {
  electricity: [
    'The generation of electricity through the combustion of fossil fuels typically yields CO2, CH4 and N2O.',
    'The emissions resulting from the purchased electricity are accounted under electricity emissions, meaning they are emissions that occur from sources not directly owned or controlled by the organization but are associated with the energy the organization consumes.',
    'Companies should account for and report Market-Based and Location-based Scope 2 emissions.',
  ],
  steam: [
    'The generation of steam through boilers, CHPs etc involves burning of fossil fuels which typically yields CO2, CH4 and N2O.',
    'The emissions resulting from the purchased steam are accounted under steam emissions, meaning they are emissions that occur from sources not directly owned or controlled by the organization but are associated with the steam consumption by the organization.',
    'Companies should account for and report Market-Based and Location-based Scope 2 emissions.',
  ],
};

export const EQUIPMENT_TIP =
  'If required type of equipment is not available in drop-down, select custom and enter the equipment name.';

export const QUANTITY_TIP =
  'This value is automatically updated from the historian. In case input is manual, daily entry can be made for the concerned tag by accessing the edit/add data option from dashboard.';

export const UOM_TIP =
  'If relevant UOM is not available, conversion to predefined UOM can be made by using relevant conversion factors while entering tag.';

const marketTip = (supplier, fallback) => [
  `The Market-Based method reflects the GHG emissions associated with the specific choices a organization makes regarding its ${supplier} supplier. The emission factors are supplier-specific emission factors, or the emissions profiles associated with renewable energy credits (RECs) and power purchase agreements (PPAs).`,
  'Estimation Method: Enter the appropriate market-based emission factors available, in order of preference listed below.',
  '1. Energy Attribute Certificates',
  '2. Contracts',
  '3. Supplier-Specific Emission Factor',
  '4. Residual Mix Factor',
  ...fallback,
];

export const MARKET_TIP_ELECTRICITY = marketTip('electricity', [
  'If Not available selected, location based emission factors will be selected based on country/grid selected',
  'Enter the market-based emission factors based on the emission method selected.',
  'If factors are not entered, market based emissions are set equal to location based emissions.',
]);

export const MARKET_TIP_STEAM = marketTip('steam', [
  'If Not available selected, emission factors will be considered/calculated based on the parameters option/inputs entered in direct line factors.',
]);

// The four market-based factor columns, shared by both tabs: [key, header].
export const MARKET_COLUMNS = [
  ['co2', 'Market CO2, kg/kWh'],
  ['ch4', 'Market CH4, kg/kWh'],
  ['n2o', 'Market N2O, kg/kWh'],
  ['co2e', 'Market CO2e, kg/kWh'],
];

// Numeric row fields: empty input -> null, otherwise a number (Angular's number inputs do the same).
export const toNumberOrNull = (v) => (v === '' || v === null || v === undefined ? null : Number(v));
