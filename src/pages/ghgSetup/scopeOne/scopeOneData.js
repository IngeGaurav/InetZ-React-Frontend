// Shared helpers + constants for the Scope 1 tabs (docs/GHG_setup/SCOPE_ONE_ANALYSIS.md).

// Angular's `tagValue` pipe + the cell logic: a row shows its expression if it has one, otherwise
// its tag. After the tag dialog the tag is stored as a JSON array string
// (`[{"name":"TAG-1","uom":""}]`), shown as the names joined by "+ "; legacy rows hold a plain name.
export const parseTags = (raw) => {
  if (!raw) {
    return [];
  }
  const s = String(raw);
  if (s.includes('{')) {
    try {
      const parsed = JSON.parse(s);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return s.split(', ').map((name) => ({ name, uom: '' }));
};

export const tagText = (row) => {
  if (row.expression) {
    return row.expression;
  }
  const raw = row.tag;
  if (raw && String(raw).includes('{')) {
    return parseTags(raw)
      .map((x) => x.name)
      .join('+ ');
  }
  return raw ?? '';
};

// Default fuel composition shown by the stationary "custom fuel" dialog (Angular's dialog default)
// and the process "leak stream" composition (which also lists Propylene).
export const FUEL_COMPONENTS = [
  'Carbon',
  'Hydrogen',
  'Methane',
  'Ethane',
  'Ethylene',
  'Propane',
  'Butane',
  'Butylene',
  'Pentane',
  'Hexane',
  'CO2',
  'N2O',
].map((name) => ({ name, massFr: '' }));

export const LEAK_COMPONENTS = [
  'Carbon',
  'Hydrogen',
  'Methane',
  'Ethane',
  'Ethylene',
  'Propane',
  'Propylene',
  'Butane',
  'Butylene',
  'Pentane',
  'Hexane',
  'CO2',
  'N2O',
].map((name) => ({ name, massFr: '' }));

// Tab help texts — Angular's tab tooltips, verbatim.
export const TAB_TIPS = {
  stationary:
    'Stationary fuel combustion sources are devices that combust solid, liquid, or gaseous fuel, generally for the purposes of producing electricity, generating steam, or providing useful heat or energy for industrial, commercial, or institutional use, or reducing the volume of waste by removing combustible matter. Stationary fuel combustion sources include, but are not limited to, boilers, simple and combined-cycle combustion turbines, engines, incinerators, and process heaters. (EPA)',
  mobile:
    'Mobile emissions come from sources capable of emitting GHGs while moving from one location to another. These include company owned/controlled both on-road and non-road vehicles such as automobiles, trucks, buses, trains, ships and other marine vessels, airplanes, tractors, construction equipment, forklifts, ride-on lawn mowers, snowmobiles, snow blowers, chainsaws, and lawn care equipment. The combustion of fuels in mobile sources emits CO2, CH4 and N2O.',
  process:
    'Process Emissions are GHGs released from sources owned or controlled by a company due activities other than combustion. GHGs released into atmosphere due to process leaks, gasket leaks, methane leaks, CO2 release due to chemical reactions like Calcination etc.',
  fugitive:
    'Fugitive emissions result from leakage and service over the operational life of the equipment and from disposal at the end of the useful life of the equipment. The leakage of refrigerant gases like HFCs and PFCs is a small but significant source of GHG emissions because of a high GWP associated with these GHGs. Common fugitive emissions sources for organizations in many sectors are refrigeration and air conditioning systems, fire suppression systems, and the purchase and release of industrial gases.',
  production:
    'Production of primary chemical or HVCs is used to calculate and report the emission intensity. Emission intensity helps in comparing the emission from different processes per unit of HVC produced by the process.',
};

// Column-header help texts shared by several tabs — Angular's, verbatim.
export const COLUMN_TIPS = {
  tag: [
    'Select the historian tag/ID from the list of pre-populated tag/ID list for respective emission source.',
    'If the activity data is calculated from multiple tags, select multiple tags and enter the relevant mathematical expression (addition, multiplication etc) in the “Unit Operation on tag” field.',
    'Selected tags can be copied and pasted in the “Unit Operation on tag” field instead of typing.',
  ],
  description: [
    'Enter the description of emission source.',
    'This description will be used for annual reports.',
  ],
  value:
    'This value is automatically updated from Historian, excel or other selected sources. Value is only to be entered in case daily/regular records of the emission source are not documented in an online format.',
};
