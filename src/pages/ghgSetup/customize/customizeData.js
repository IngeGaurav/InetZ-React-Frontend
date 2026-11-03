// Helpers + constants for GHG Setup -> Customize (docs/GHG_setup/CUSTOMIZE_ANALYSIS.md).
import { parseTags } from '@/pages/ghgSetup/scopeOne/scopeOneData';

export const FACTORS = ['co2', 'ch4', 'n2o', 'co2e'];
export const CUSTOM_KEY = {
  co2: 'customCo2',
  ch4: 'customCh4',
  n2o: 'customN2o',
  co2e: 'customCo2e',
};
export const FACTOR_LABEL = { co2: 'CO2', ch4: 'CH4', n2o: 'N2O', co2e: 'CO2e' };

// `id` is unique only within an emission type (ids of different tables overlap).
export const rowKey = (row) => `${row.type}-${row.id}`;

/** Angular's `tagValue` pipe: a stored tag list shows its names joined by "+ ", else the tag. */
export const tagText = (row) =>
  row.tag && String(row.tag).includes('{')
    ? parseTags(row.tag)
        .map((t) => t.name)
        .join('+ ')
    : (row.tag ?? '');

/** Angular's `upperCase`: first letter capitalised. */
export const upperFirst = (v) => (v ? v.charAt(0).toUpperCase() + v.slice(1) : v);

export const fuelText = (fuel) => (fuel === 'custom' ? 'Custom' : (fuel ?? ''));

/**
 * Angular's `getFormattedValue`: more than 4 decimals -> 5 decimals; otherwise the value as-is when
 * it is positive; zero, negative and missing values are shown as blank.
 */
export const formatFactor = (value) => {
  if (value) {
    const decimals = value.toString().split('.')[1];
    if (decimals && decimals.length > 4) {
      return Number(value).toFixed(5);
    }
  }
  return value > 0 ? value : '';
};

// "1 Jan of the baseline year" etc. are not needed here; these are the column help texts, verbatim.
export const TIPS = {
  tag: 'The historian tag/ID, mathematical expression containing the historian tags and manually added entries in Scope 1 emission source is automatically updated.',
  description:
    'Description of emission source entered in Scope 1 an Scope 2 emissions are automatically updated.',
  site: 'Site name of the respective emission source is automatically updated.',
  plant: 'Plant name of the respective emission source is automatically updated.',
  fuel: 'Fuel/custom fuel selected for respective emission source in GHG setup is automatically updated.',
  type: 'The assigned category of Emission source in GHG setup e.g. Stationary, Mobile, Process emissions, Fugitive emissions, Electricity and Steam are automatically updated.',
  defaults:
    'Pre-defined emission factors from selected emission factor database in setup screen is automatically updated. It is used for CO₂ emission calculations.',
  custom: [
    'Users can assign specific custom factors to recalculate emissions. These emission factors replaces default factors used for CO2 emission calculations.',
    'It is suggested to modify the default factors only if better estimates are available. The UOM of emission factor should be.',
    '1. kg/tonne (mass basis) & kg/TJ (Duty basis) is IPCC database is selected in Setup screen.',
    '2. kg/tonne (mass basis) & kg/mmBTU (Duty basis) is DEFRA database is selected in Setup screen.',
    '3. kg/short ton (mass basis) & kg/mmBTU (Duty basis) is EPA database for CO2 is selected in Setup screen.',
    '4. g/short ton (mass basis) & g/mmBTU (Duty basis) is EPA database for CH4 and N2O is selected in Setup screen.',
  ],
};

const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );

/**
 * "Print Input": a standalone printable page of the rows currently shown (filters applied), with
 * the entered custom factors (raw, so a real 0 is printed - Angular's display hides zeros), headed "GHG Inventory Setup" and the logo. Values are HTML-escaped.
 */
export const buildPrintHtml = (rows, getCustom, logoUrl) => {
  const body = rows
    .map(
      (r) => `<tr>
        <td>${esc(tagText(r))}</td><td>${esc(r.description)}</td><td>${esc(r.site)}</td>
        <td>${esc(r.plant)}</td><td>${esc(fuelText(r.fuel))}</td><td>${esc(upperFirst(r.type))}</td>
        ${FACTORS.map((f) => `<td>${esc(formatFactor(r[f]))}</td>`).join('')}
        ${FACTORS.map((f) => `<td>${esc(getCustom(r, f) ?? '')}</td>`).join('')}
      </tr>`
    )
    .join('');
  const head = [
    'ID/Tag',
    'Description',
    'Site',
    'Plant',
    'Fuel',
    'Type',
    ...FACTORS.map((f) => `Default ${FACTOR_LABEL[f]}`),
    ...FACTORS.map((f) => `Custom ${FACTOR_LABEL[f]}`),
  ]
    .map((h) => `<th>${esc(h)}</th>`)
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>GHG Inventory Setup</title>
  <style>
    body { font-family: Arial, sans-serif; font-size: 11px; margin: 20px; }
    .header { text-align: center; margin-bottom: 16px; }
    .header img { max-height: 40px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #333; padding: 6px 8px; text-align: left; }
    th { background: #f4f4f4; }
    tr { page-break-inside: avoid; }
    thead { display: table-header-group; }
    @page { size: auto; margin: 15mm; }
  </style></head><body>
  <div class="header"><img src="${esc(logoUrl)}" alt="iNetZ"><h1>GHG Inventory Setup</h1></div>
  <table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>
  </body></html>`;
};
