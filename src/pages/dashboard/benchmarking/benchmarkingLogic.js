// Pure domain rules for Equipment Benchmarking (PROJECT_DOCUMENTATION.md §3/§4/§6/§7), kept apart
// from the UI and from the Excel-parsing service so the business rules read in one place and can
// be unit-tested without a DOM or a workbook fetch.
//
// Workbook revision (2026-12-04): Equipment/KPI join on Equip_type (was Equip_id); a new Asset
// sheet (scoped to an equipment via Equip_type) lets the wizard narrow to a specific asset;
// Tag_details now joins to Asset via Asset_id — a blank Asset_id is a default/global tag, shown
// regardless of which asset is selected, not a data-quality gap.
import { normalizeEquipId } from '@/services/benchmarkingService';

const caseInsensitive = (a, b) =>
  String(a).localeCompare(String(b), undefined, { sensitivity: 'base' });

// §2.4 — Equipment sheet: an Equip_type used by more than one equipment row.
export const getDuplicateEquipIdWarning = (equipmentRows) => {
  const counts = new Map();
  equipmentRows.forEach((r) => {
    if (r._Equip_type_key === null) {
      return;
    }
    counts.set(r._Equip_type_key, (counts.get(r._Equip_type_key) ?? 0) + 1);
  });
  const duplicateCount = [...counts.values()].filter((n) => n > 1).length;
  return duplicateCount
    ? `${duplicateCount} Equip_type value(s) are used by more than one row in the Equipment sheet.`
    : null;
};

// Asset sheet: an Asset_id used by more than one asset row.
export const getDuplicateAssetIdWarning = (assetRows) => {
  const counts = new Map();
  assetRows.forEach((r) => {
    if (r._Asset_id_key === null) {
      return;
    }
    counts.set(r._Asset_id_key, (counts.get(r._Asset_id_key) ?? 0) + 1);
  });
  const duplicateCount = [...counts.values()].filter((n) => n > 1).length;
  return duplicateCount
    ? `${duplicateCount} Asset_id value(s) are used by more than one row in the Asset sheet.`
    : null;
};

// §2.4 — rows that don't map to a known key in a reference sheet: a blank/unmappable key, and a
// key that doesn't match any known one. `knownKeys` is the reference sheet's normalized key set;
// `warnBlank: false` (used for Tag_details → Asset_id) skips the blank check, since a blank there
// is a deliberate default-tag marker, not missing data.
export const getMappingWarnings = (
  rows,
  knownKeys,
  sheetLabel,
  {
    keyField = '_Equip_type_key',
    refLabel = 'Equip_type',
    refSheetLabel = 'Equipment',
    warnBlank = true,
  } = {}
) => {
  const blank = rows.filter((r) => r[keyField] === null).length;
  const orphan = rows.filter((r) => r[keyField] !== null && !knownKeys.has(r[keyField])).length;
  const warnings = [];
  if (warnBlank && blank) {
    warnings.push(`${blank} row(s) in ${sheetLabel} have a blank or unmappable ${refLabel}.`);
  }
  if (orphan) {
    warnings.push(
      `${orphan} row(s) in ${sheetLabel} reference a ${refLabel} not found in the ${refSheetLabel} sheet.`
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
    if (!r.Equipment || r._Equip_type_key === null) {
      return;
    }
    const dedupeKey = `${r.Equipment}__${r._Equip_type_key}`;
    if (seen.has(dedupeKey)) {
      return;
    }
    seen.add(dedupeKey);
    options.push({ name: r.Equipment, equipId: r.Equip_type, key: r._Equip_type_key });
  });
  return options.sort((a, b) => caseInsensitive(a.name, b.name));
};

// Step 1 validation — a name must resolve to exactly one Equip_type.
export const resolveEquipmentSelection = (name, equipmentRows) => {
  const matches = equipmentRows.filter((r) => r.Equipment === name && r._Equip_type_key !== null);
  const distinctKeys = [...new Set(matches.map((m) => m._Equip_type_key))];
  if (distinctKeys.length === 0) {
    return {
      key: null,
      equipId: null,
      error: `Equipment "${name}" could not be mapped to an Equip_type.`,
    };
  }
  if (distinctKeys.length > 1) {
    return {
      key: null,
      equipId: null,
      error: `Equipment "${name}" maps to multiple Equip_type values. Correct the Equipment sheet before proceeding.`,
    };
  }
  return { key: distinctKeys[0], equipId: matches[0].Equip_type, error: null };
};

// Step 1b — Assets belonging to the selected equipment (Asset.Equip_type === the equipment's
// key), deduped by (name, key), sorted alphabetically case-insensitive.
export const buildAssetOptions = (assetRows, equipTypeKey) => {
  const seen = new Set();
  const options = [];
  assetRows.forEach((r) => {
    if (!r.Asset_name || r._Asset_id_key === null || r._Equip_type_key !== equipTypeKey) {
      return;
    }
    const dedupeKey = `${r.Asset_name}__${r._Asset_id_key}`;
    if (seen.has(dedupeKey)) {
      return;
    }
    seen.add(dedupeKey);
    options.push({ name: r.Asset_name, assetId: r.Asset_id, key: r._Asset_id_key });
  });
  return options.sort((a, b) => caseInsensitive(a.name, b.name));
};

// Step 1b validation — a name must resolve to exactly one Asset_id within the selected equipment.
export const resolveAssetSelection = (name, assetRows, equipTypeKey) => {
  const matches = assetRows.filter(
    (r) => r.Asset_name === name && r._Equip_type_key === equipTypeKey && r._Asset_id_key !== null
  );
  const distinctKeys = [...new Set(matches.map((m) => m._Asset_id_key))];
  if (distinctKeys.length === 0) {
    return {
      key: null,
      assetId: null,
      error: `Asset "${name}" could not be mapped to an Asset_id for this equipment.`,
    };
  }
  if (distinctKeys.length > 1) {
    return {
      key: null,
      assetId: null,
      error: `Asset "${name}" maps to multiple Asset_id values. Correct the Asset sheet before proceeding.`,
    };
  }
  return { key: distinctKeys[0], assetId: matches[0].Asset_id, error: null };
};

// Step 2 — KPIs for the selected equipment, deduped by (KPI, Direction), conflicting-direction
// KPIs excluded and surfaced as a warning instead. KPI stays equipment-scoped (Equip_type), not
// asset-scoped, per the workbook's design.
export const buildKpiOptions = (kpiRows, equipTypeKey) => {
  const forEquipment = kpiRows.filter((r) => r._Equip_type_key === equipTypeKey && r.KPI);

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

// §4.3 — Active tag filtering rule, shared by Steps 3 & 4. Tags now join to the selected Asset via
// Asset_id; a tag with a blank Asset_id is a default/global tag included no matter which asset (or
// none yet) is selected.
export const buildActiveTags = (tagRows, assetIdKey) => {
  const forAsset = tagRows.filter(
    (r) => r.TagName && (r._Asset_id_key === null || r._Asset_id_key === assetIdKey)
  );

  const statuses = forAsset.map((r) => (typeof r.Status === 'string' ? r.Status.trim() : r.Status));
  const hasActive = statuses.some((s) => typeof s === 'string' && s.toLowerCase() === 'active');
  const hasAnyNonBlank = statuses.some((s) => s !== null && s !== undefined && s !== '');

  let filtered;
  if (hasActive) {
    filtered = forAsset.filter(
      (r) => typeof r.Status === 'string' && r.Status.trim().toLowerCase() === 'active'
    );
  } else if (hasAnyNonBlank) {
    // Fail-open: Status has data but none say "Active" — fall back to blank-Status rows rather
    // than leaving the asset with zero selectable tags.
    filtered = forAsset.filter((r) => r.Status === null || r.Status === undefined);
  } else {
    filtered = forAsset;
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
      assetId: r.Asset_id,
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
export const addYearsYmd = (ymd, delta) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return toYmd(new Date(y + delta, m - 1, d));
};
// Latest selectable "From" date for Step 5's dateRange mode — exactly 1 year before today. No
// lower bound: the user can pick any date further back than that.
export const maxTrainingFromYmd = () => addYearsYmd(todayYmd(), -1);
// Earliest selectable "To" date once a "From" date is picked — the gap between From and To must
// be at least 1 year, so To's floor is From + 1 year (its ceiling stays today, handled separately).
export const minTrainingToYmd = (fromDate) => (fromDate ? addYearsYmd(fromDate, 1) : null);

// Minimum "number of days" of training data (Step 5 numberOfDays mode) — same 1-year floor as
// the dateRange mode's From date, expressed as a day count instead of a calendar date.
export const MIN_TRAINING_DAYS = 365;

// Step 5 — From/To (or "last N days") → validated start/end. Lexical comparison of 'YYYY-MM-DD'
// strings sorts the same as date order, so no Date parsing is needed for the comparisons.
export const validateTrainingPeriod = ({ mode, fromDate, toDate, days }) => {
  const today = todayYmd();

  if (mode === 'numberOfDays') {
    if (days === '' || days === null || days === undefined) {
      return { startDate: null, endDate: null, error: null, warning: null };
    }
    if (Number(days) < MIN_TRAINING_DAYS) {
      return {
        startDate: null,
        endDate: null,
        error: `Number of days must be at least ${MIN_TRAINING_DAYS}.`,
        warning: null,
      };
    }
    return {
      startDate: addDaysYmd(today, -Number(days)),
      endDate: today,
      error: null,
      warning: null,
    };
  }

  const from = fromDate;
  const to = toDate;

  if (!from || !to) {
    return { startDate: null, endDate: null, error: null, warning: null };
  }
  if (to > today) {
    return {
      startDate: null,
      endDate: null,
      error: null,
      warning: 'The To date cannot be in the future. Please select a date up to today.',
    };
  }
  if (from > maxTrainingFromYmd()) {
    return {
      startDate: null,
      endDate: null,
      error: 'The From date must be at least 1 year before today.',
      warning: null,
    };
  }
  if (to < minTrainingToYmd(from)) {
    return {
      startDate: null,
      endDate: null,
      error: 'The To date must be at least 1 year after the From date.',
      warning: null,
    };
  }
  return { startDate: from, endDate: to, error: null, warning: null };
};

// §4.4 readiness — Equipment + Asset + KPI + Load Tag only; Additional Tags / Training Period /
// Run Time are deliberately not required (ported as-is; see PROJECT_DOCUMENTATION.md §9 open
// question 1). Asset was added as a required selection alongside Equipment/KPI/Load Tag since
// Load Tag can no longer be chosen without it.
export const computeReadiness = ({ equipmentKey, assetKey, kpi, loadTag }) =>
  Boolean(equipmentKey && assetKey && kpi && loadTag);

export { normalizeEquipId };
