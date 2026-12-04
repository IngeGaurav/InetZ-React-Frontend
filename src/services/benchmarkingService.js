import * as XLSX from 'xlsx';

/**
 * Equipment Benchmarking data access (docs/EQUIPMENT_BENCHMARKING_ANALYSIS.md). Port of the
 * Python/Streamlit tool's Excel loader (PROJECT_DOCUMENTATION.md §2) — there is no backend route
 * for this yet, so the workbook itself (`Interface_working.xlsx`) is served as a static asset and
 * parsed in the browser with SheetJS instead of pandas/openpyxl. The shape returned here
 * (`{ equipment, kpi, tagDetails, tagData }`) is what a future REST API would hand back, so only
 * this file should need to change when that API exists.
 */
const WORKBOOK_URL = '/data/Interface_working.xlsx';

const REQUIRED_SHEETS = {
  Equipment: ['Equipment', 'Equip_type'],
  KPI: ['Equip_type', 'KPI', 'Direction'],
  Tag_details: [
    'TagName',
    'Description',
    'UOM',
    'Status',
    'Minimum',
    'Maximum',
    'Asset_id',
    'Plant ID',
  ],
  Tag_data: ['date', 'Tag', 'Value'],
  Tag_data_org: ['date'],
  Asset: ['Asset_name', 'Equip_type', 'Asset_id'],
};

const trim = (v) => (typeof v === 'string' ? v.trim() : v);

// §2.3.1 — trim every string cell; blanks stay as null/undefined, never ''.
const cleanRow = (row) => {
  const out = {};
  Object.entries(row).forEach(([key, value]) => {
    const trimmed = trim(value);
    out[key] = trimmed === '' ? null : trimmed;
  });
  return out;
};

const sheetToRows = (workbook, sheetName) => {
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: null, raw: true });
  return rows.map(cleanRow);
};

const assertSchema = (workbook) => {
  Object.entries(REQUIRED_SHEETS).forEach(([sheetName, columns]) => {
    if (!workbook.SheetNames.includes(sheetName)) {
      throw new Error(`Workbook is missing the required sheet "${sheetName}".`);
    }
    const sheet = workbook.Sheets[sheetName];
    const header = (XLSX.utils.sheet_to_json(sheet, { header: 1 })[0] ?? []).map((h) => trim(h));
    const missing = columns.filter((c) => !header.includes(c));
    if (missing.length) {
      throw new Error(`Sheet "${sheetName}" is missing required column(s): ${missing.join(', ')}.`);
    }
  });
};

// §2.3.3 — numeric-string equivalence ("1" / 1 / "1.0" all key to "1"); otherwise trimmed,
// case-folded text. Blank/NaN → null (cannot be matched to anything).
export const normalizeEquipId = (raw) => {
  if (raw === null || raw === undefined) {
    return null;
  }
  const str = String(raw).trim();
  if (str === '') {
    return null;
  }
  const num = Number(str);
  if (!Number.isNaN(num) && Number.isInteger(num)) {
    return String(num);
  }
  return str.toLowerCase();
};

const withEquipIdKey = (rows) =>
  rows.map((r) => ({ ...r, _Equip_id_key: normalizeEquipId(r.Equip_type) }));

/**
 * Fetches and parses the workbook. `bypassCache: true` (the "Refresh Data" action) forces a
 * network re-read instead of the browser's HTTP cache — there is no server-side mtime to watch
 * from a static asset, so unlike the Streamlit app this never reloads on its own (deviation,
 * recorded in the analysis doc).
 */
export const benchmarkingService = {
  async load({ bypassCache = false } = {}) {
    const url = bypassCache ? `${WORKBOOK_URL}?t=${Date.now()}` : WORKBOOK_URL;
    const res = await fetch(url, { cache: bypassCache ? 'no-store' : 'default' });
    if (!res.ok) {
      throw new Error(`Could not load ${WORKBOOK_URL} (HTTP ${res.status}).`);
    }
    const buffer = await res.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
    assertSchema(workbook);

    return {
      sourcePath: WORKBOOK_URL,
      equipment: withEquipIdKey(sheetToRows(workbook, 'Equipment')),
      kpi: withEquipIdKey(sheetToRows(workbook, 'KPI')),
      tagDetails: withEquipIdKey(sheetToRows(workbook, 'Tag_details')),
      tagData: sheetToRows(workbook, 'Tag_data'),
    };
  },
};
