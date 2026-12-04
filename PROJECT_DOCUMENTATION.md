# Equipment Benchmarking & Optimization — Project Documentation

> Purpose of this document: describe what the current Python/Streamlit application does,
> why it exists, and exactly how it behaves (data model, validations, business rules,
> UI flow) so that an equivalent module can be rebuilt inside an existing React
> application. The **UI/visual layer will change** (Streamlit widgets → React
> components/typography), but the **business logic, data model, validations, and
> workflow must remain identical**.

---

## 1. What this project is

A single-page internal tool (built with **Python + Streamlit**) that lets an engineer
configure the inputs required to run an **equipment optimization / benchmarking model**.

It does **not** run the optimization model itself. It is purely a **configuration /
input-collection wizard**: the user walks through 6 steps to select an equipment, a KPI
(the variable to optimize), a "load tag" (primary input), optional additional tags, a
training data period, and a model run time. At the end it shows a **summary** of
everything selected. A note in the UI explicitly states that "Model execution and
automatic scheduling are not yet implemented" — i.e., this screen is the front door to a
model-scheduling system that will be built later.

All reference/master data (equipment list, KPIs, tag metadata, and historical tag values)
comes from a single **Excel workbook** (`Interface_working.xlsx`) that acts as the
"backend" for now. In the React version, this Excel-backed data access will presumably be
replaced by real API calls, but the **shape of the data and the rules applied to it should
carry over unchanged**.

---

## 2. Data source (current "backend")

### 2.1 File
- Default file: `Interface_working.xlsx`, located beside the script.
- Path can be overridden via the `BENCHMARKING_WORKBOOK` environment variable.
- The file is read with `pandas.read_excel(engine="openpyxl")`.
- The app caches the parsed data and **reloads automatically when the file's modified
  timestamp changes** (there's also a manual "Refresh Data" button in the sidebar that
  clears the cache and resets all selections).

### 2.2 Required sheets and columns

| Sheet | Required columns (must exist) | Purpose |
|---|---|---|
| `Equipment` | `Equipment`, `Equip_id` | Master list of equipment (id ↔ name) |
| `KPI` | `Equip_id`, `KPI`, `Direction` | KPIs available per equipment, and whether each should be maximized or minimized |
| `Tag_details` | `Equip_id`, `TagName`, `Description`, `UOM`, `Status`, `Minimum`, `Maximum`, `Plant ID` | Metadata for every instrument/sensor "tag" belonging to equipment |
| `Tag_data` | `date`, `Tag`, `Value` | Long-format historical tag values (one row per date+tag) |
| `Tag_data_org` | `date` | Wide-format historical tag values (one column per tag) — currently only checked for existence, not used in the UI yet |

Observed in the actual workbook (for reference — not strictly required by the loader):
- `Equipment` sheet rows look like: `Boiler (1)`, `Furnace (2)`, `CGC (3)`, …
- `KPI` sheet rows look like: `Boiler → Specific Energy Consumption → Lower`,
  `Boiler → Specific Steam Generation → Higher`, `Furnace → Ethylene Production → Higher`.
- `Tag_details` rows look like: `kpi_sec — Specific Energy Consumption — UOM "-" — Active`,
  `Amb_temp.pv — Ambient Temperature — DEG F — Active`, etc. Extra columns exist in the
  real file beyond the required set (`tag_id`) and are simply ignored.
- `Tag_data` is the long/tidy format (`date`, `Tag`, `Value`) used for historical values.
- The workbook also contains two sheets not used by this screen yet: `variable_table`,
  `Inputs` — out of scope for this doc, but worth knowing they exist for future work.

### 2.3 Loading & cleaning rules (apply to every sheet)
1. **Trim whitespace** on every text/string cell (leading/trailing spaces removed); blank
   cells (`NaN`) are left as missing, not turned into empty strings.
2. **Schema check**: if a required sheet is missing, or a required column is missing from
   a sheet, loading fails hard with a clear error message naming the sheet/column.
3. **Equip_id normalization** (`Equipment`, `KPI`, `Tag_details` sheets only): equipment
   IDs may appear as `1`, `1.0`, or `"1"` in Excel. All are normalized to a canonical
   string key:
   - If the value parses as a number and is a whole number → normalized to the integer
     string (`1`, `2`, …).
   - Otherwise → the trimmed, **case-folded** string value is used as-is.
   - Blank/NaN → normalized key is `None` (cannot be matched to anything).
   - This normalized key (`_Equip_id_key`) is what's actually used to join KPI/tags to an
     equipment — never the raw `Equip_id` value directly. **This rule must be ported
     exactly** to whatever join/lookup logic replaces it in React/API land, or equipment
     matching will silently break for numeric-vs-text ID mismatches.

### 2.4 Data-quality validations (non-fatal — shown as warnings, not blockers)
Run once per load, surfaced as warning banners at the top of the page:
- For `KPI` and `Tag_details` sheets:
  - Rows with a blank/unmappable `Equip_id` → warning with count.
  - Rows whose `Equip_id` doesn't match any ID in the `Equipment` master → warning with
    count.
- `Equipment` sheet: if any `Equip_id` value is used by more than one equipment row
  (duplicate IDs) → warning.

These are **warnings only** — the app still loads and functions; they just flag
suspicious master data to the user.

---

## 3. Core domain concepts / entities

| Entity | Key fields | Notes |
|---|---|---|
| **Equipment** | `Equipment` (name), `Equip_id` | One record per physical equipment/unit. Name must be unique per ID; duplicates are flagged. |
| **KPI** | `Equip_id`, `KPI` (name), `Direction` (`Higher` / `Lower`) | The "optimization objective" for a piece of equipment. `Direction` says whether the model should maximize or minimize this KPI. A KPI name can exist for multiple equipment, but must have exactly one `Direction` per (equipment, KPI) pair. |
| **Tag** | `TagName`, `Description`, `UOM`, `Status`, `Equip_id`, (`Minimum`, `Maximum`, `Plant ID` also present but not currently surfaced in the UI logic) | A sensor/variable belonging to an equipment (e.g. temperature, flow, pressure tag). `Status` of `Active` filters which tags are selectable (see §4.3/4.4). |
| **Tag_data** | `date`, `Tag`, `Value` | Historical time series values per tag (long format). Not yet consumed by any UI step, but is validated for schema on load — likely feeds the (future) model training step. |

---

## 4. Workflow / Steps (the actual wizard)

The screen is a **linear, state-dependent wizard** rendered top-to-bottom, all steps on
one page (not separate pages/routes). Each step depends on the previous one being
completed; earlier steps being cleared cascades and resets later steps. This
**cascading reset behavior must be replicated** in React state management (e.g. clearing
equipment clears KPI/tags/dates; changing equipment resets everything downstream).

### Step 1 — Select Equipment
- A single dropdown ("Equipment") populated from the `Equipment` sheet.
- List is **deduplicated** (by Equipment name + normalized ID) and **sorted
  alphabetically, case-insensitively**.
- Rows with blank `Equipment` name or unmappable `Equip_id` are excluded from the list.
- **Validation / error states**:
  - If the selected equipment name can't be mapped to any `Equip_id` → error, stop.
  - If the selected equipment name maps to **more than one distinct** `Equip_id` (bad
    master data) → error: *"Equipment '<name>' maps to multiple Equip_id values. Correct
    the Equipment sheet before proceeding."* — stops the user from continuing with
    ambiguous data.
- On selecting a **different** equipment than previously selected: **all downstream
  selections are reset** (KPI, direction, load tag, additional tags, search boxes,
  training period back to defaults of "last 30 days").
- Selecting the placeholder "(Select equipment)" clears everything and shows an info
  message: *"Select an equipment to enable the KPI and tag selection steps."*
- On success, shows the resolved `Equip_id` as a caption.

### Step 2 — Select Variable for Optimization (KPI)
- Disabled/blocked until Step 1 is complete (shows "Complete Step 1 first.").
- Dropdown populated with KPIs belonging to the selected equipment (joined via the
  normalized Equip_id key), deduplicated by (KPI, Direction), sorted alphabetically.
- If no KPI rows exist for this equipment → warning: *"No KPI records were found for this
  equipment in the KPI sheet."*
- **Validation — conflicting KPI directions**: if the *same KPI name* has more than one
  distinct `Direction` value for this equipment (bad master data), that KPI is:
  - Flagged with a warning naming the KPI and asking the user to fix the workbook.
  - **Excluded from the selectable dropdown options entirely** (can't be chosen until
    fixed).
- Once a KPI is chosen, its `Direction` ("Higher" or "Lower", or "Not specified" if
  missing) is displayed as a caption — this tells the user whether the model will try to
  maximize or minimize that KPI.
- Defensive re-check at selection time: if somehow the chosen KPI still has multiple
  directions, show a warning and clear the selection (belt-and-suspenders validation).

### Step 3 — Select Load Tag
- Disabled/blocked until Step 1 is complete.
- This is the **primary input tag** for the model (singular selection).
- Tags are first filtered to the selected equipment, then to **Active** tags only — see
  §4.3 "Active tag filtering rule" below (shared logic with Step 4).
- If no eligible tags exist → warning: *"No eligible tags were found for this equipment in
  Tag_details."*
- **Requires a search-first interaction model**: there is no plain dropdown of all tags.
  The user must type a search string (matched against `TagName` OR `Description`,
  case-insensitive, substring match) before any options appear.
  - Empty search → info message, no results, no selection possible.
  - Search with no matches → info message: *"No tags match this search."*
  - Search with matches → results shown in a **table** (`TagName`, `Description`, `UOM`
    columns) AND as options in a dropdown, each option labeled
    `"<TagName> — <Description or 'No description'> [<UOM or 'UOM not specified'>]"`.
- Selecting a load tag stores `{TagName, Description, UOM, Equip_id}`.
- **Cross-step rule**: if the tag just chosen as the Load Tag was *also* already present
  in the "Additional Tags" selection (Step 4), it is **automatically removed** from
  Additional Tags (a tag cannot be both the load tag and an additional tag
  simultaneously).

### Step 4 — Select Additional Important Tags (optional, multi-select)
- Disabled/blocked until Step 1 is complete.
- Multiple tags can be added here; this step is explicitly optional.
- Available tag pool = Active tags for the equipment, **excluding** whichever tag is
  currently the Load Tag.
- Same search-first interaction as Step 3 (search by TagName/Description substring,
  case-insensitive).
- On a search with matches: results shown in a table, plus a **multi-select** control to
  pick one or more of the matched tags, plus an explicit **"Add selected tags"** button.
  - Clicking "Add" merges the newly chosen tags into a persistent dictionary of selected
    additional tags, keyed by `TagName` (so re-adding an already-selected tag is a no-op
    overwrite, not a duplicate).
  - **Important UX rule**: changing the search text does **not** clear previously added
    tags — the "selected additional tags" list persists independently of whatever is
    currently typed in the search box. Each distinct search string gets its own
    multiselect widget instance (so prior picks in the multiselect for an old search don't
    leak into a new search), but the committed/"Added" list is a single shared running
    list for the whole step.
- The currently selected additional tags are always displayed below the search box as a
  table (`TagName`, `Description`, `UOM`), with a dropdown + **"Remove selected tag"**
  button to remove one at a time.
- If nothing is selected: info message *"No additional tags selected. This step is
  optional; you can continue."*

### 4.3 — Active tag filtering rule (shared by Steps 3 & 4)
For a given equipment's tags:
1. Drop rows with blank `TagName`.
2. Look at the `Status` column:
   - If **at least one** tag row for this equipment has `Status` == `"Active"`
     (case-insensitive, trimmed) → **only** those `Active` rows are kept.
   - Else, if `Status` has *some* non-blank values but none equal to `"Active"` → fall
     back to keeping rows where `Status` is blank (fail-open fallback).
   - Else (all `Status` blank) → nothing is filtered out by status (fail-open).
3. Duplicate `TagName` values are collapsed, keeping the **first** occurrence.
4. Sort alphabetically, case-insensitive, by `TagName`.

This "fail open" behavior is a deliberate design choice (per inline comment in the code)
so that equipment without clean `Status` data don't end up with zero selectable tags. It
should be preserved in the ported logic.

### Step 5 — Select Training Data Period
Not gated behind equipment selection (always rendered, though conceptually part of the
same configuration).
- Two mutually exclusive modes, selected via radio buttons:
  1. **"Enter From and To dates"** — two date pickers (`From date`, `To date`), displayed
     in `DD/MM/YYYY` format. Defaults: From = today − 30 days, To = today.
  2. **"Specify number of days"** — a single numeric input ("Number of days of training
     data"), integer, min 1, max 3650, default 30. From/To are derived as
     `today − N days` → `today`.
- **Validations**:
  - `From` must be ≤ `To` → else error: *"From date must be on or before To date."* and
    the resulting start/end are cleared (treated as invalid/not selected).
  - `To` cannot be in the future (> today) → else warning: *"The To date cannot be in the
    future. Please select a date up to today."*, start/end cleared.
  - Otherwise, the resolved `training_start_date` / `training_end_date` are stored, and a
    caption confirms the period in `DD/MM/YY` format.

### Step 6 — Select Model Run Time
- A single time picker, default `06:00`.
- No additional validation (any time of day is valid).
- Static info note shown beneath it: *"This UI captures the desired run time; a
  scheduling/trigger mechanism will be required to execute the model automatically."* —
  i.e. this field is captured for future use but **nothing is actually scheduled yet**.

### Step 7 — Selection Summary (read-only recap)
Always rendered at the bottom, reflecting live state:
- Left column: Equipment name, Equip_id, selected KPI, Direction.
- Right column: Load Tag (name + description + UOM), Additional Tags (count + table).
- Below: Training Data Period (formatted `DD/MM/YY to DD/MM/YY`, or "Not valid / not
  selected"), Model Run Time (`HH:MM`, or "Not selected").
- Any unset field shows a `"Not selected"` / `"Not available"` placeholder — never blank.

### 4.4 Final "readiness" check
At the very bottom of the page, a derived boolean determines whether the **minimum
required** selections are complete:

```
ready = Equipment selected AND KPI selected AND Load Tag selected
```

Note: **Additional Tags, Training Period, and Model Run Time are NOT required** for
"ready" — only Equipment + KPI + Load Tag are mandatory. (Training Period/Run Time having
their own internal validation doesn't gate this flag in the current code — worth
confirming with the business owner whether that's intentional before porting, since it
means a user can be marked "ready" even with an invalid/unset training period.)
- If ready → success banner: *"Steps 1–6 selections are complete. Additional tags are
  optional. Model execution and automatic scheduling are not yet implemented."*
- Else → info banner: *"Select an equipment, KPI, and load tag to complete the required
  selections."*

---

## 5. Sidebar / global controls
- Shows the current data source file path (read-only, informational).
- **"Refresh Data" button**: clears the cached Excel data (forces re-read from disk) and
  resets *all* selections back to their initial defaults (equivalent to a full form reset
  + data reload). This should map to something like a "reload reference data" action in
  React — likely an API refetch + form reset.

---

## 6. State model summary (for React state design)

Suggested shape of the equivalent client-side state (names can be adapted to your
conventions):

```
{
  selectedEquipmentName: string | null,
  selectedEquipId: string | number | null,      // raw id, display only
  selectedEquipIdKey: string | null,             // normalized id, used for all joins
  selectedKpi: string | null,
  selectedDirection: "Higher" | "Lower" | "Not specified" | null,
  selectedLoadTag: { tagName, description, uom, equipId } | null,
  selectedAdditionalTags: { [tagName]: { tagName, description, uom, equipId } },
  loadTagSearch: string,
  additionalTagSearch: string,
  trainingPeriodMode: "dateRange" | "numberOfDays",
  trainingFromDate: Date,
  trainingToDate: Date,
  trainingDays: number,
  trainingStartDate: Date | null,   // derived + validated
  trainingEndDate: Date | null,     // derived + validated
  modelRunTime: string  // "HH:MM", default "06:00"
}
```

Key behavioral rules to reproduce exactly:
1. Changing equipment → reset KPI, direction, load tag, additional tags, both search
   boxes, and training period back to defaults (last 30 days).
2. Selecting a Load Tag that's already in Additional Tags → remove it from Additional
   Tags automatically.
3. Additional Tags list persists across search-text changes (it's a separate "committed"
   list, not derived from the search box).
4. Equip_id normalization logic (numeric-string equivalence + case-insensitive text
   compare) must be used for **any** equipment-based lookup/join (KPI list, tag list).
5. KPIs/tags with conflicting/ambiguous master data (multiple directions for one KPI,
   multiple IDs for one equipment name) must be **excluded from selection** and surfaced
   as a warning, not silently picked.
6. "Active" tag filter has a fail-open fallback when Status data is incomplete (§4.3).
7. Readiness = Equipment + KPI + Load Tag only.

---

## 7. Validation rules — quick reference table

| # | Field / Step | Rule | Failure behavior |
|---|---|---|---|
| 1 | Workbook load | All 5 required sheets present, each with its required columns | Hard error, app stops |
| 2 | Equipment | Name must map to exactly one Equip_id | Error, selection blocked |
| 3 | KPI | A given KPI name must have exactly one Direction per equipment | That KPI excluded from list + warning |
| 4 | Load Tag | Must come from Active tags (or fallback set) for the selected equipment | N/A — just filters the pool |
| 5 | Load Tag search | Non-empty query required before results show | Info message, no action |
| 6 | Additional Tags | Cannot include the current Load Tag | Auto-removed if conflict arises |
| 7 | Training dates | From ≤ To | Error, dates treated as unset |
| 8 | Training dates | To ≤ today | Warning, dates treated as unset |
| 9 | Training days | Integer, 1–3650 | Enforced by input min/max |
| 10 | Model run time | Any valid time | No validation |
| 11 | Equipment master | No duplicate Equip_id across equipment rows | Warning banner only (non-blocking) |
| 12 | KPI/Tag_details rows | Equip_id must exist in Equipment master | Warning banner only (non-blocking) |

---

## 8. Features checklist (for scoping the React module)

- [x] Load/parse reference data from a backing data source (currently Excel; will likely
      become REST/GraphQL API calls).
- [x] Data-quality validation banners (warnings) shown independent of form validation.
- [x] Cascading, resettable multi-step selection form (not literal wizard pages — all
      visible on one scrollable page, steps enable/disable based on prior completion).
- [x] Searchable, filtered dropdown/autocomplete pattern (used twice: Load Tag,
      Additional Tags) — search-first, no "browse all" option.
- [x] Single-select (Load Tag) vs multi-select-with-persistence (Additional Tags) patterns.
- [x] Date-range picker with two alternate input modes (explicit range vs. "last N days").
- [x] Time picker for a daily run schedule (captured only, not yet actionable).
- [x] Live summary/recap panel reflecting current form state.
- [x] Manual data-refresh control.
- [ ] Model execution / scheduling (explicitly NOT implemented yet — out of scope, called
      out directly in the UI copy).
- [ ] Any use of `Tag_data` / `Tag_data_org` (historical values) beyond schema validation
      — not yet wired into any UI step. Likely future scope (e.g., showing a preview
      chart of the training data period).

---

## 9. Open questions worth raising with the business owner before/while porting

1. Should "readiness" also require a valid Training Period (currently it doesn't)?
2. `Tag_details.Minimum`, `Maximum`, and `Plant ID` are loaded/validated but never
   displayed or used — are they meant for a future feature (e.g., range validation on
   historical data)?
3. `Tag_data` / `Tag_data_org` are schema-validated on every load but not used anywhere in
   this screen — confirm whether the React version needs to actually fetch/display this
   (e.g., a chart of the selected Load Tag's history for the chosen training period),
   since that seems like the natural next step this screen is building toward.
4. The two extra workbook sheets (`variable_table`, `Inputs`) found in the actual file are
   not referenced by the code at all — confirm whether they're leftover/unused or feed a
   different, not-yet-built part of the tool.
