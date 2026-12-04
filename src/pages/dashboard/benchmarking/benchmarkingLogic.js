// Pure domain rules for Equipment Benchmarking (PROJECT_DOCUMENTATION.md §3/§4/§6/§7), kept apart
// from the UI and from the Excel-parsing service so the business rules read in one place and can
// be unit-tested without a DOM or a workbook fetch.
import { normalizeEquipId } from '@/services/benchmarkingService';

const caseInsensitive = (a, b) =>
  String(a).localeCompare(String(b), undefined, { sensitivity: 'base' });

// §2.4 — Equipment sheet: an Equip_id used by more than one equipment row.
export const getDuplicateEquipIdWarning = (equipmentRows) => {
  const counts = new Map();
  equipmentRows.forEach((r) => {
    if (r._Equip_id_key === null) {
      return;
    }
    counts.set(r._Equip_id_key, (counts.get(r._Equip_id_key) ?? 0) + 1);
  });
  const duplicateCount = [...counts.values()].filter((n) => n > 1).length;
  return duplicateCount
    ? `${duplicateCount} Equip_id value(s) are used by more than one row in the Equipment sheet.`
    : null;
};

// §2.4 — KPI / Tag_details: rows with a blank/unmappable Equip_id, and rows whose Equip_id isn't
// in the Equipment master. `sheetLabel` is just for the warning text.
export const getMappingWarnings = (rows, equipmentRows, sheetLabel) => {
  const knownKeys = new Set(equipmentRows.map((r) => r._Equip_id_key).filter((k) => k !== null));
  const blank = rows.filter((r) => r._Equip_id_key === null).length;
  const orphan = rows.filter(
    (r) => r._Equip_id_key !== null && !knownKeys.has(r._Equip_id_key)
  ).length;
  const warnings = [];
  if (blank) {
    warnings.push(`${blank} row(s) in ${sheetLabel} have a blank or unmappable Equip_id.`);
  }
  if (orphan) {
    warnings.push(
      `${orphan} row(s) in ${sheetLabel} reference an Equip_id not found in the Equipment sheet.`
    );
  }
  return warnings;
};

// Step 1 — dedupe by (name, key), drop blank name / unmappable id, sort alphabetically
// case-insensitive.
export const buildEquipmentOptions = (equipmentRows) => {
  const seen = new Set();
  const options = [];
  equipmentRows.forEach((r) => {
    if (!r.Equipment || r._Equip_id_key === null) {
      return;
    }
    const dedupeKey = `${r.Equipment}__${r._Equip_id_key}`;
    if (seen.has(dedupeKey)) {
      return;
    }
    seen.add(dedupeKey);
    options.push({ name: r.Equipment, equipId: r.Equip_id, key: r._Equip_id_key });
  });
  return options.sort((a, b) => caseInsensitive(a.name, b.name));
};

// Step 1 validation — a name must resolve to exactly one Equip_id.
export const resolveEquipmentSelection = (name, equipmentRows) => {
  const matches = equipmentRows.filter((r) => r.Equipment === name && r._Equip_id_key !== null);
  const distinctKeys = [...new Set(matches.map((m) => m._Equip_id_key))];
  if (distinctKeys.length === 0) {
    return {
      key: null,
      equipId: null,
      error: `Equipment "${name}" could not be mapped to an Equip_id.`,
    };
  }
  if (distinctKeys.length > 1) {
    return {
      key: null,
      equipId: null,
      error: `Equipment "${name}" maps to multiple Equip_id values. Correct the Equipment sheet before proceeding.`,
    };
  }
  return { key: distinctKeys[0], equipId: matches[0].Equip_id, error: null };
};

// Step 2 — KPIs for the selected equipment, deduped by (KPI, Direction), conflicting-direction
// KPIs excluded and surfaced as a warning instead.
export const buildKpiOptions = (kpiRows, equipIdKey) => {
  const forEquipment = kpiRows.filter((r) => r._Equip_id_key === equipIdKey && r.KPI);

  const directionsByKpi = new Map();
  forEquipment.forEach((r) => {
    const set = directionsByKpi.get(r.KPI) ?? new Set();
    set.add(r.Direction ?? null);
    directionsByKpi.set(r.KPI, set);
  });

  const conflicting = [...directionsByKpi.entries()].filter(([, set]) => set.size > 1);
  const conflictingNames = new Set(conflicting.map(([kpi]) => kpi));
  const warnings = conflicting.map(
    ([kpi, set]) =>
      `KPI "${kpi}" has conflicting Direction values (${[...set].map((d) => d ?? 'blank').join(', ')}) for this equipment. Fix the KPI sheet — it has been excluded from selection.`
  );

  const seen = new Set();
  const options = [];
  forEquipment.forEach((r) => {
    if (conflictingNames.has(r.KPI)) {
      return;
    }
    const dedupeKey = `${r.KPI}__${r.Direction ?? ''}`;
    if (seen.has(dedupeKey)) {
      return;
    }
    seen.add(dedupeKey);
    options.push({ kpi: r.KPI, direction: r.Direction ?? 'Not specified' });
  });
  options.sort((a, b) => caseInsensitive(a.kpi, b.kpi));

  return { options, warnings, isEmpty: forEquipment.length === 0 };
};

// §4.3 — Active tag filtering rule, shared by Steps 3 & 4.
export const buildActiveTags = (tagRows, equipIdKey) => {
  const forEquipment = tagRows.filter((r) => r._Equip_id_key === equipIdKey && r.TagName);

  const statuses = forEquipment.map((r) =>
    typeof r.Status === 'string' ? r.Status.trim() : r.Status
  );
  const hasActive = statuses.some((s) => typeof s === 'string' && s.toLowerCase() === 'active');
  const hasAnyNonBlank = statuses.some((s) => s !== null && s !== undefined && s !== '');

  let filtered;
  if (hasActive) {
    filtered = forEquipment.filter(
      (r) => typeof r.Status === 'string' && r.Status.trim().toLowerCase() === 'active'
    );
  } else if (hasAnyNonBlank) {
    // Fail-open: Status has data but none say "Active" — fall back to blank-Status rows rather
    // than leaving the equipment with zero selectable tags.
    filtered = forEquipment.filter((r) => r.Status === null || r.Status === undefined);
  } else {
    filtered = forEquipment;
  }

  const seen = new Set();
  const tags = [];
  filtered.forEach((r) => {
    if (seen.has(r.TagName)) {
      return;
    }
    seen.add(r.TagName);
    tags.push({
      tagName: r.TagName,
      description: r.Description ?? null,
      uom: r.UOM ?? null,
      equipId: r.Equip_id,
    });
  });
  return tags.sort((a, b) => caseInsensitive(a.tagName, b.tagName));
};

// Steps 3 & 4 — search-first: an empty query returns no results (no "browse all" mode).
export const searchTags = (tags, query) => {
  const needle = (query ?? '').trim().toLowerCase();
  if (!needle) {
    return [];
  }
  return tags.filter(
    (t) =>
      t.tagName.toLowerCase().includes(needle) ||
      (t.description ?? '').toLowerCase().includes(needle)
  );
};

const pad = (n) => String(n).padStart(2, '0');
const toYmd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayYmd = () => toYmd(new Date());
export const addDaysYmd = (ymd, delta) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return toYmd(new Date(y, m - 1, d + delta));
};

// Step 5 — From/To (or "last N days") → validated start/end. Lexical comparison of 'YYYY-MM-DD'
// strings sorts the same as date order, so no Date parsing is needed for the comparisons.
export const validateTrainingPeriod = ({ mode, fromDate, toDate, days }) => {
  const today = todayYmd();
  const from = mode === 'numberOfDays' ? addDaysYmd(today, -Number(days || 0)) : fromDate;
  const to = mode === 'numberOfDays' ? today : toDate;

  if (!from || !to) {
    return { startDate: null, endDate: null, error: null, warning: null };
  }
  if (from > to) {
    return {
      startDate: null,
      endDate: null,
      error: 'From date must be on or before To date.',
      warning: null,
    };
  }
  if (to > today) {
    return {
      startDate: null,
      endDate: null,
      error: null,
      warning: 'The To date cannot be in the future. Please select a date up to today.',
    };
  }
  return { startDate: from, endDate: to, error: null, warning: null };
};

// §4.4 readiness — Equipment + KPI + Load Tag only; Additional Tags / Training Period / Run Time
// are deliberately not required (ported as-is; see PROJECT_DOCUMENTATION.md §9 open question 1).
export const computeReadiness = ({ equipmentKey, kpi, loadTag }) =>
  Boolean(equipmentKey && kpi && loadTag);

export { normalizeEquipId };
