# GHG Setup → "Scope 1 Emissions" tab — Analysis, React Implementation & Backend Backlog

> Angular route: `#/dashboard/emission-scope-one?showDetail=false&siteId=<id>&siteName=<name>&details=false` (lazy `EmissionScopeOneModule`, child of the Angular "dashboard" = GHG Setup section).
> React route: **`/GHG_setup/emission-scope-one`** (`?siteId=&siteName=`). Parent doc: [README.md](README.md).
> Angular: `EmissionScopeOneComponent` (`InetZ Frontend/InetZ-Frontend/src/app/emission-scope-one/`) hosting five tab components — `StationaryComponent`, `MobileTabComponent`, `ProcessEmissionsComponent`, `FugitiveEmissionsComponent`, `ProductionComponent` — and the shared dialogs `TagModalComponent`, `CompositionDialogComponent`, `CustomFuelDialogComponent`, `CustomeDateExcelComponent`, `ConfirmationDialogComponent`. (`HeaderDropdownComponent` is unused demo code.)
> Backend: `EmissionsController` (`@RequestMapping("emissions")`) → `EmissionServiceImpl`; `DecarbController` (`general/*`) → `DecarbServiceImpl`; row models `EmissionsStationary / Mobile / ProcessEmission / FugitiveEmission / Production`.
> React: `src/pages/ghgSetup/scopeOne/` (+ `src/services/emissionsService.js`). **Implemented — see Section F.**
> Same format as [SETUP_ANALYSIS.md](SETUP_ANALYSIS.md) and `docs/EDIT_ENTER_DATA_ANALYSIS.md`.
>
> **How to read this document:** **A** what Angular does · **B** every problem found (Angular → problem → impact → what React does → what to do later) · **C** backend backlog `SC1-BE-*` · **D** frontend work list `SC1-FE-*` · **E** decisions · **F** implemented + deviations · **G** status & verification.
>
> **Why this page matters:** these rows are the **inputs of every Scope 1 number in the product**. Each row is a historian tag (or expression over tags) + fuel/equipment + unit; the backend's background run turns them into `calculation_history`, which feeds the Emission Dashboard, Annual Report and Targets. A save/delete here changes reported numbers on the **next recalculation** — which nothing triggers automatically (B.4) — and the backend evaluates the user-supplied tag *expression* as JavaScript (B.2).

---

## A. Current (Angular) Implementation

### A.1 Routing, sidebar, access

- `app-routing.module.ts`: `dashboard` → `MainLayoutComponent` (`AuthGuard`) → child `emission-scope-one` → lazy `EmissionScopeOneModule` (`path: ''` → `EmissionScopeOneComponent`). No resolvers. `AuthGuard` only checks that a token exists; the declared role list is not enforced (cross-cutting, `docs/backend-context.md`).
- **Sidebar** (`dashbaord.json`): `Scope 1 Emissions` with a sub-menu. `side-bar.component.ts` replaces the placeholder sub-menu with **one entry per site** (`general/site`), each linking to the same route with `queryParams { showDetail, siteId, siteName, details }`. Clicking the parent row navigates to the **first site the user can write to**; clicking a site the user cannot write to shows "You don't have access to this site." and does not navigate. (`showDetail`/`details` are sidebar leftovers — nothing on this page reads them.)
- **In-page access**: `ngOnInit` sends the `USER` role (`hasDashboardAccess()` false) to `/landing-page`. Per site, `isWriteAccess(siteId)` (SUPER_ADMIN = all; others need an entry in `userSiteAccessDetails` with `access`) controls **every control that changes data**: Add, row Edit/Save/Delete, the Excel buttons, tag/composition pop-ups (they return immediately without access). A user who types a URL with a site they cannot write to gets a read-only view.
- `siteId` comes from the query string; a missing one is sent to the API as `undefined`.

### A.2 Page structure

`p-tabView` with five tabs, **each tab component is created only while active** (`*ngIf="activeTabIndex === n"`), so every tab loads its own data when opened and unsaved edits are lost on a tab switch. Each tab header has a help tooltip (verbatim text in `scopeOneData.js` `TAB_TIPS`).

Every tab shows **one card per site/plant** returned by the API: the site's own table first (plantId 0), then each plant (`"<Site> – <Plant>"`), each with an **Add** button and a table. Rows are read-only until the pencil is clicked (**row edit mode**); the check icon saves that row; the trash icon deletes (after a confirm). "Add" inserts a blank editing row **at the top** and is disabled until the current top row is complete. Empty card → "No data available".

| Tab | Columns (✎ = editable in edit mode) | Required to save | Excel |
|---|---|---|---|
| **Stationary** | ID/Tag ✎(dialog) · Description ✎ · *Equipment Type ✎ (plant tables only; "custom" → name dialog)* · Fuel ✎ ("custom" → composition dialog) · Consumption Type ✎ (Flow/Duty) · UOM ✎ · Value ✎ (shown `1.2-2`) · Actions | tag, description, fuel, UOM, value (consumption type not checked) | — |
| **Mobile** | ID/Tag · Description · Fuel · Vehicle Type · Input Type · Value · Unit · Mileage · Mileage Unit · Actions; card header has **BioDiesel Blending %** and **Ethanol Blending %** | all of them | ✔ |
| **Process** | ID/Tag · Description · Composition ✎(dialog) · UOM · Value · Actions | tag, description, UOM, composition | ✔ |
| **Fugitive** | ID/Tag · Equipment Type · Gas Type · **New Equipment** (Capacity, Recharged) · **Existing Equipment** (Capacity, Recharged) · **Demobbed Equipment** (Capacity, Recovered) · Inventory Change · Operating Months · Method · Actions (two-row grouped header) | tag, equipment type, gas type | ✔ |
| **Production** | ID/Tag · Description · UOM · Value · Actions | tag, description, UOM | — |

Add is enabled when the top row is complete (Stationary: tag, description, fuel, consumption type, UOM, value; Mobile: all; Process: tag, description, composition, value, UOM; Fugitive: tag + equipment type; **Production: always**).

**Pop-ups.** *Tag* (`TagModalComponent`): one or more historian tags from `general/masterTags` (+ add/remove/copy) and an optional "Unit Operation on tag" expression (typing limited to `A-Za-z0-9+-*/()._`); saved as `tag = JSON.stringify([{name, uom}])` + `expression`; the table shows the expression if present, else the tag names joined by `+ `. *Composition* (`CompositionDialogComponent`): component → mass/mole fraction list (default 12 components; process "leak stream" adds Propylene), a UOM (fraction type) and — for custom fuels — a name and a "Custom Fuel List" of fuels already defined elsewhere (`emissions/customFuelList`); **total must not exceed 1**, no normalisation. *Custom equipment name*: one text field.

### A.3 Backend APIs used

All via `ApiService`, wrapped `{ status, data }`.

| # | Call | When | Purpose |
|---|---|---|---|
| 1 | `GET emissions/{type}/{siteId}` (`type` = stationary/mobile/process/fugitive/production) | tab open; site change | rows grouped per site/plant. **Side effect:** inserts default blending rows for every site/plant lacking one (B.12) |
| 2 | `GET general/dropdown?tabName=<Stationary/Mobile/Process/Fugitive/Production>` | tab open | fuels, UOMs, consumption/input/mileage units, equipment/gas/method lists (client filters by `type`/`subType`/`parentType`) |
| 3 | `GET general/dropdown?type=Vehicle Type&tabName=Mobile` | Mobile | vehicle types (each has `vehicleFuel`) |
| 4 | `GET general/masterTags` | tag dialog | historian tag list |
| 5 | `GET emissions/customFuelList` | composition dialog | custom fuels in use |
| 6 | **`POST emissions`** | row Save | insert (no `id`) or update (`id`); body = the whole row + `siteId`, `plantId` (null for the site's own table), `type` (selects the backend subclass/table) |
| 7 | **`DELETE emissions/{id}/{type}`** | confirmed delete of a saved row | deletes the row only |
| 8 | `GET general/blendingValues` · **`POST general/blendingValues`** | Mobile | blending % per site/plant · save `{bioBlending, ethanolBlending, siteId, plantId}` |
| 9 | `GET general/template?name=Mobile|Pocess|Fugitive` | "Template Download" | .xlsx template (key spelled "Pocess") |
| 10 | **`POST emissions/upload{Mobile|Process|Fugitive}/{siteId}`** (multipart `file`, `date`) | "Fetch Excel Data" | back-fills from the sheet |
| 11 | `GET general/getRunDate` | date dialogs | default date — **despite its name it returns 1 January of the organisation's baseline year, not the last run** (`DecarbServiceImpl.getRunDate`) |
| 12 | **`GET general/completeSetup?date=`** | "recalculate" prompt, Yes | **deletes `calculation_history` / `decarb_raw_data` / `output_data` from `date` and restarts the calculation** |

### A.4 Backend: controller → service → SQL

- `POST /emissions` (`EmissionsBase` Jackson-subtyped by `type`): `createEmision` → per class `updateData(table, em, "id", [id])` when `id > 0`, else `save(...)`; an exception → `ResponseModel(400,"error")`, otherwise `200 "success"`. `updateData` **swallows its own exceptions** and **skips null fields** (a value can never be cleared), so a failed/ineffective UPDATE still answers `200 success`.
- `GET /emissions/{type}/{siteId}`: first loops every site and plant, **INSERTing missing `blending_value` rows**, then `SELECT * FROM emissions_<type> WHERE plant_id IS NOT NULL AND site_id=? ORDER BY id` + the site-level rows, grouped per plant; plants of the site are matched with `f.getSiteId() == siteId` on boxed `Integer`s (B.12); a plant with no rows is added empty.
- `DELETE /emissions/{id}/{type}`: `DELETE FROM <table> WHERE id=?` through a type→table map. Calculated `calculation_history` rows are **not** touched (they disappear only after a recalculation).
- `GET /general/dropdown?tabName=…`: builds `SELECT * FROM dropdown_field WHERE tab_name='…' AND database='<db>' …` by string concatenation, then replaces Fuel rows with `type='Fuel' AND database='<organisation's db>' AND tab_name='…'`. **`database.setName("IPCC")` is hard-coded** before the non-fuel query — every non-fuel list (UOMs, equipment, gas types…) always comes from the IPCC rows whichever emission-factor database the organisation chose.
- Calculation (background, `CalculationServiceImpl`): each row's `calculateExpression` replaces tag names inside `expression` with the raw values and **evaluates the string with the GraalVM JS `ScriptEngine`** (`graalEngine.eval(this.expression)`); a negative result is clamped to 0.
- Excel uploads parse the workbook (`parseExcelToPojo*`) and back-fill (`ProcessBackFillingServiceImpl`); any exception → `BAD()` inside HTTP 200.
- `completeSetup(date)`: deletes history/raw/output from `date`, resets `decarb_run_detail`, starts the load; exceptions are printed and the response is still `OK()`; empty `date` → 1 Jan of the baseline year.

### A.5 Frontend business logic

- **Fuel list vs. saved rows**: after each load, any saved `fuelType` id not present in the current fuel list → toast "A change in the database has been detected, and the fuel entries need to be reset." (Stationary, Mobile.)
- **Custom fuel / equipment**: choosing a fuel named "custom" (or `dropdownType = 'custom'`) opens the composition dialog; an eye icon re-opens it; the saved name/composition/UOM go in `customFuel` / `customFuelData` / `massFraction`; the row then shows the custom name instead of the fuel name. Equipment type "custom" → name dialog → `customEquipmentName`.
- **Dependent lists** (shared across all rows, rewritten by whichever dropdown fired last): Stationary UOMs ← Consumption Type; Mobile vehicle types ← Fuel (on focus), units ← Input Type.
- **Save**: validate (table above) → `POST emissions` with the whole row → toast "Data saved successfully" (always, whatever the body says) → re-GET the tab (all other unsaved rows are replaced). Mobile converts selected numeric fields to strings first. Save and delete set `isChangesDetected`.
- **Delete**: confirm → saved row: `DELETE` + re-GET; unsaved row: dropped locally.
- **Leaving the page** (`ngOnDestroy`): `recalculatePopup()` — if anything was saved/deleted, "Configuration changes have been detected. Would you like to recalculate?" with a date picker (default = 1 January of the organisation's baseline year); Yes → `completeSetup(date)`.
- **Excel**: "Fetch Excel Data" → hover panel → "Fetch Excel Data" (date dialog "Select a date to upload your data") → file picker → upload; "Template Download". No refresh after upload.

---

## B. Problems found — impact, frontend handling, backend follow-up

IDs are referenced from C/D (`SC1-BE-n`, `SC1-FE-n`).

### B.1 SQL injection in `GET general/dropdown` (`type`, `tabName`) — *Security, High*
- String-concatenated into SQL (`… tab_name='" + tabName + "'`). Called here with fixed tab names; reachable by anyone with a token. Same as `SETUP_ANALYSIS.md` B.1.
- **React:** passes values via axios `params`; prevents nothing server-side. **Backend — SC1-BE-1:** bind parameters; allow-list `tabName`/`type`.

### B.2 The tag **expression** is evaluated as JavaScript on the server — *Security, High*
- **Angular:** the UI only lets `A-Za-z0-9+-*/()._` be typed; that filter is client-side only. The saved `expression` string is later passed (after tag-name substitution) to `graalEngine.eval(...)` for every row, in all emission models.
- **Problem / impact:** any authenticated client can `POST /emissions` with an arbitrary `expression`; whatever the GraalVM JS context permits runs inside the backend process (host-class/IO access depends on the engine's configuration, which was not reviewed). Even legitimate expressions are fragile: tag names are substituted with plain `String.replace`, so a tag that is a substring of another (`FIC10` / `FIC100`) corrupts the expression; a missing raw value becomes the text `null`.
- **React:** keeps the same input filter (and also applies it to pasted text). Cannot be mitigated client-side. **Backend — SC1-BE-2:** replace `eval` with a small arithmetic-expression parser (numbers, `+ - * / ( )`, tag references by exact token), validate on save, reject anything else; if `eval` must stay, run it in a locked-down context (no host access, timeouts). Add a test with `java.lang.System.exit(0)` and with overlapping tag names.

### B.3 Failed writes are reported as success — *Correctness / data integrity, High*
- **Angular:** shows "Data saved successfully" / "deleted" / "File uploaded successfully!" whenever the HTTP call succeeds; the body `status` is read by only a few calls (Production save; Mobile/Fugitive/Production delete). The backend answers HTTP 200 with body `400` on failure, and `updateData` swallows UPDATE errors (answers `200 success`).
- **Impact:** a user believes a row/blending/upload was stored when it was not (or the row was silently left unchanged).
- **React (deviation D-1):** treats only body `status === 200` as success, otherwise an error toast and the user's edits stay. Cannot fix the swallowed-exception case. **Backend — SC1-BE-3:** `updateData` must throw / report affected rows; map to a non-200 with a message.

### B.4 Nothing recalculates after a change; the prompt is the only trigger, and it is destructive — *Correctness / UX, High*
- **Angular:** saving/deleting only changes `emissions_*` rows. Reported numbers change after the background run, which recalculates only if the user answers **Yes** to the prompt shown **when leaving the page** (and the answer is not remembered). "Yes" deletes calculation history from the chosen date onwards and recomputes: the default date is **1 January of the organisation's baseline year** (`getRunDate` is misnamed — it does not return the last run), i.e. by default a **full recalculation from the baseline year**, which is slow, and a user who picks a later date leaves the earlier periods stale; the deletion happens **before** the recalculation succeeds, non-atomically, and exceptions are swallowed (a failed load leaves the history deleted and the call answering success).
- **React (implemented, deviation D-2 — closes open item GS-1):** the prompt is ported (`recalcSlice` + `RecalculatePrompt`, mounted in the layout): any save/delete (and the Mobile blending save, and an Equity-Share change on Setup) flags "changes detected"; leaving the page asks, with a date picker (default = 1 January of the organisation's baseline year, max today). The date is always sent (Angular sends `date=undefined` if its dialog was never opened). Logout clears the flag.
- **Backend — SC1-BE-4:** recalculate in a transaction or into new rows then swap; return failures; default the date from the earliest changed row. **Later — SC1-FE-1:** show which period will be recalculated and a warning that history from that date is deleted.

### B.5 No server-side authorisation — *Security, High*
- `POST /emissions`, `DELETE /emissions/{id}/{type}`, uploads and blending take any `siteId`/`id`; `isWriteAccess` and the `USER` redirect are client-only. Any token can create/overwrite/delete rows of any site (and `DELETE` works on any table in the type map, including `electricity`/`steam`).
- **React:** hides write controls without access exactly as Angular; the site picker also greys out sites the user cannot write to (B.14). **Backend — SC1-BE-5:** enforce role + site access on every emission endpoint.

### B.6 Fugitive: header over "Existing Equipment" is mislabelled — *UI bug, Medium*
- **Angular:** second header row reads `Capacity | Recharged | **Recharged | Capacity** | Capacity | Recovered`, but the cells under "Existing Equipment" are `oldCapacityKg`, `oldRechargedKg` — so the two columns are labelled the wrong way round.
- **React (deviation D-3):** labelled by the data (Capacity, Recharged). The tooltip text agrees with this order.

### B.7 Fugitive: the numeric cells cannot be edited — *Functionality gap, Medium–High*
- **Angular:** every numeric cell (New/Existing/Demobbed capacity, recharged, recovered, Inventory Change, Operating Months) is a plain `<span>`; the `p-cellEditor` blocks are commented out. These values can only arrive from the **Excel upload** (or the tag), never from this table, although the column help text says "Enter this data…".
- **React:** read-only, exactly as Angular (parity). **Later — SC1-FE-2:** decide whether to re-enable editing (the backend model accepts the values; `operationMonth` is an `Integer`).

### B.8 Excel upload — *Robustness / UX, Medium*
- No validation of file type/size/content; a bad workbook gives `BAD()` inside HTTP 200 (Angular still says "uploaded"); no per-row error report; the table is not refreshed afterwards; uploads are not flagged as "changes detected"; the template key is the misspelled `Pocess` (and so was the downloaded file name); `date` is whatever the dialog last stored (`undefined` if never opened).
- **React:** body status checked, success/failure toast, the tab refetches after an upload, the date is always sent, downloaded file named "Process Emission Entry Sheet.xlsx". **Backend — SC1-BE-6:** validate and return row-level results.

### B.9 Process: composition shown for every row is the last one edited — *UI bug, Low–Medium*
- **Angular:** one page-level `consumptionLable` string is shown in every row's Composition cell, so after editing one row all rows display its component names. **React (deviation D-4):** each row shows its own components.

### B.10 Mobile blending — *Frontend bugs, Medium*
- Percentages are saved from `rowDtls.data[0].siteId/plantId`, so **a card with no rows cannot save at all** (TypeError); the "has it changed?" check for the second field compares with the value captured when the *first* field was focused; values are not validated (negative, > 100, text); inputs are editable by users without access (the save is then silently skipped).
- **React:** uses the card's own site/plant ids, compares each field with its saved value, inputs are disabled without access; no range validation (parity). **Later — SC1-FE-3 / SC1-BE-7:** 0–100 validation on both sides.

### B.11 Dependent dropdown lists leak between rows — *Frontend bug, Medium*
- Stationary UOMs, Mobile vehicle types and units live in one page-level list rewritten by whichever dropdown fired last; another row being edited then offers the wrong options, and changing Consumption/Input Type does not reset the already-chosen UOM/unit, so a mismatched pair (e.g. Flow with a duty UOM) can be saved.
- **React (deviation D-5):** each row's options follow **its own** current Fuel / Input Type / Consumption Type. A previously chosen but now filtered-out UOM/unit is **not reset** (parity) — **Later — SC1-FE-4:** reset it and validate the pair.

### B.12 `GET emissions/{type}/{siteId}` writes data and has an Integer-identity bug — *Backend, High (latent)*
- Every GET loops all sites/plants and INSERTs missing `blending_value` rows (a write on a read, N+1 queries per call, swallowed errors). It matches plants with `f.getSiteId() == siteId` on boxed `Integer`s — reference comparison, correct only for ids −128…127. For a site with id ≥ 128 its **plant tables silently disappear** (same pattern in `getOrgChart`).
- **React:** no workaround possible. **Backend — SC1-BE-8:** `.equals`/`intValue()`; create blending rows when a site/plant is created (already done in `saveSite`/`savePlant`), not on read.

### B.13 Custom fuel handling — *Frontend bugs, Medium*
- Opening the composition dialog **overwrites the saved custom-fuel name with the fuel's own name ("Custom")** every time; switching a row from custom to a normal fuel leaves `customFuel` set, and the table then keeps showing the old custom name instead of the new fuel; the fuel name is not required or unique; the dialog accepts any total ≤ 1 (including 0 or negative parts) and a floating-point total of "1" can read as more than 1.
- **React (deviation D-6):** the saved name is kept; leaving "custom" clears `customFuel/customFuelData/massFraction`; a 1e-9 tolerance on the ≤ 1 rule. **Later — SC1-FE-5:** require a name and a positive total.

### B.14 Site selection: Angular's sidebar vs React's title-row filter — *Behaviour note*
- Angular picked the site from a sidebar sub-menu (a click on a site without access showed an error); the page itself also rendered read-only for a typed URL. **React (by instruction, deviation D-7):** the site dropdown is in the page title row; sites without write access are **greyed out and cannot be selected**; the first accessible site is chosen by default and written to the URL (`siteId`, `siteName`) so reload/deep links work. A URL naming a site without access still renders read-only (parity). A user with no accessible site sees "You don't have access to any site.".

### B.15 Weak row validation — *Data quality, Medium*
- `value` is optional in Process/Production/Fugitive; no sign/range checks anywhere (the backend clamps negatives to 0 at calculation); descriptions may be whitespace; Stationary's *save* rule ignores consumption type though its *Add* rule requires it; Production's Add is never gated; a tag dialog can store an empty list `[]`. **React:** same rules (parity), except the tag dialog needs a tag in every row. **Later — SC1-FE-6 / SC1-BE-9.**

### B.16 Dropdown data is always from the IPCC database — *Backend, Medium*
- `getDropdown` hard-codes `database.setName("IPCC")` (and would NPE without an organisation); only the Fuel list honours the organisation's emission-factor database. Unit/equipment/gas/method lists therefore never follow a DEFRA/EPA choice. **React:** shows what the API returns. **Backend — SC1-BE-10:** confirm intent; remove the override or document it.

### B.17 Deleting a row leaves its calculated history — *Data integrity, Medium*
- `DELETE` removes the `emissions_*` row only; `calculation_history` rows already produced for it remain (and keep feeding dashboards/reports) until a recalculation from an early enough date. **React:** the recalculate prompt (B.4) is the mitigation; no immediate fix. **Backend — SC1-BE-4.**

### B.18 Minor / maintainability — *Low*
- The whole row — including backend-calculated fields (`co2`, `ch4`, …) and the UI flag `isEditing` — is posted back; the tag is stored as JSON-in-a-string and `uom` ids as strings; `console.log` in saves; `HeaderDropdownComponent` and the page-level commented code are dead; `TagModal` is shared with Scope 2 (steam/enthalpy block) — only the Scope 1 part is ported; the tag dialog's trash icon always removed the *last* tag (React removes the clicked one, and never leaves zero rows — D-8); `saveCustomFuel`, `customEquipmentList`, `updateEquipment`, `deleteEquipment` endpoints exist but this page never calls them.

---

## C. Backend backlog

| ID | Priority | Item | Acceptance test |
|---|---|---|---|
| **SC1-BE-1** | High | Bind parameters / allow-list in `getDropdown` | `tabName=x' OR '1'='1` returns nothing |
| **SC1-BE-2** | **High** | Stop `eval`-ing the user `expression`: arithmetic parser + validation on save | `System.exit`-style payload rejected; `FIC10`/`FIC100` evaluated correctly |
| **SC1-BE-3** | High | `updateData` must not swallow errors; save/delete must report failure | forced constraint violation → non-200 |
| **SC1-BE-4** | High | Safe recalculation (transactional / swap), earliest-changed date, report failures; remove or recompute history of deleted rows | failed load does not leave history deleted |
| **SC1-BE-5** | High | Role + site-access checks on `POST/DELETE emissions`, uploads, blending | `USER` / other-site token → 403 |
| **SC1-BE-6** | Medium | Excel upload: validate and return row-level results | bad sheet → 400 with messages |
| **SC1-BE-7** | Low | Validate blending 0–100 | out-of-range → 400 |
| **SC1-BE-8** | High (latent) | `Integer` `==` → `.equals`; no writes on `GET emissions/…` | site id 200 shows its plants |
| **SC1-BE-9** | Medium | Validate emission rows (`@Valid`: required fields, value ≥ 0, ids exist) | invalid payload → 400 |
| **SC1-BE-10** | Medium | Remove/justify the hard-coded `"IPCC"` in `getDropdown` | dropdown lists follow the organisation's database |
| **SC1-BE-11** | Low | Null-safe `getOrg()` in `getDropdown`; null raw values in `calculateExpression` | no NPE with empty DB / missing tag |

## D. Frontend work list (not implemented — needs approval)

| ID | Item | Related |
|---|---|---|
| **SC1-FE-1** | Recalculate prompt: show the affected period + warning that history from the date is deleted | B.4 |
| **SC1-FE-2** | Decide whether Fugitive numeric cells become editable | B.7 |
| **SC1-FE-3** | Blending 0–100 validation | B.10 |
| **SC1-FE-4** | Reset/validate UOM / unit when Consumption / Input Type changes | B.11 |
| **SC1-FE-5** | Custom fuel: require a name and a positive total | B.13 |
| **SC1-FE-6** | Stricter row validation (value required where meaningful, ≥ 0, trimmed text) | B.15 |
| **SC1-FE-7** | Unsaved-changes guard on tab/site switch (Angular silently drops edits) | A.2 |
| **SC1-FE-8** | Read-only "view" mode for sites without access (today: greyed out in the picker; a typed URL still renders read-only) | B.14 |

## E. Decisions

| # | Decision | Status |
|---|---|---|
| E.1 | Route `/GHG_setup/emission-scope-one`; site chosen in the title row, **not** the sidebar; the sidebar entry is a plain link (no sub-menu). | Taken |
| E.2 | Tables are plain MUI-themed `<table>`s, **not** MUI X DataGrid (Annual Report precedent): one small card per site/plant, row-level edit mode with pop-up editors in cells, and (Fugitive) a two-row grouped header with merged cells — none of which map onto DataGrid's row model. | Taken |
| E.3 | The recalculate-on-leave prompt is ported **now** (closes GS-1) because Scope 1 is where it matters most. | Taken |
| E.4 | Parity first (`CLAUDE.md`): B.7, B.10 (validation), B.15 are reproduced and listed, not fixed. | Taken |

## F. React: what is implemented

### F.1 Files

| File | Purpose |
|---|---|
| `src/pages/ghgSetup/scopeOne/ScopeOnePage.jsx` | Route component: role redirect, site dropdown in the title row (greyed-out inaccessible sites), tabs with help tooltips, per-site/per-tab remount, recalc-on-leave |
| `…/tabs/{Stationary,Mobile,Process,Fugitive,Production}Tab.jsx` | One file per tab: column definitions, required-field rule, Add rule, dependent lists, custom fuel/equipment, blending, Excel menu |
| `…/components/EmissionTable.jsx` | The themed table card (title, Add, optional grouped header, row actions) |
| `…/components/EmissionTabView.jsx` | Loading / error / per-plant cards / delete confirmation |
| `…/components/cells.jsx`, `cellUtils.js` | Input / Select / dialog-field / eye cells; `sameId`, `nameOf`, `fmtValue` |
| `…/components/tabParts.jsx` | Shared tag / description / value columns, `useTagDialog`, `filled` |
| `…/components/TagDialog.jsx`, `CompositionDialog.jsx`, `NameDialog.jsx`, `DialogHeader.jsx` | The pop-ups |
| `…/components/ExcelMenu.jsx` | "Fetch Excel Data" menu: date dialog → file picker → upload; template download |
| `…/hooks/useEmissionTab.js` | Load, local edit copy, save / delete / refetch, access check, "changes detected" |
| `…/hooks/useTabDropdown.js`, `useFuelMismatchWarning.js` | Tab dropdown data; the "fuel entries need to be reset" toast |
| `…/scopeOneData.js` | Tag helpers, default compositions, Angular's tab/column help texts |
| `src/services/emissionsService.js` | All Scope 1 API calls (checks body `status` on writes) |
| `src/redux/slices/recalcSlice.js`, `src/components/common/RecalculatePrompt/` | "Recalculate?" flag + layout-level dialog (also used by Setup) |
| `src/components/common/Dropdown`, `InfoTip`, `ConfirmDialog` | Dropdown gained `searchable`, `isOptionDisabled`/`disabledHint`, `disabled`; `InfoTip` and `ConfirmDialog` are new shared components |
| `src/routes/index.jsx`, `constants/routes.js`, `layouts/DashboardLayout/shellNav.js`, `api/endpoints.js`, `constants/queryKeys.js` | Route, nav entry (`built: true`), endpoints, query keys |

### F.2 Behaviour reproduced from Angular

Five tabs (data loaded per active tab, per site); one card per site/plant with Add (top-row-complete rule) and row edit mode; all column sets, required rules and Add rules (A.2); tag dialog (multi-tag, copy, expression filter, JSON storage, expression-or-names display); custom fuel composition (default components, custom fuel list, total ≤ 1) and custom equipment name; Stationary equipment column only for plant tables; fuel-vs-database warning; Mobile blending % per card; Mobile id/value stringification; Process leak-stream composition; Fugitive grouped header and read-only numeric cells; Excel date → upload and template download; delete confirm with local removal of unsaved rows; write controls only with site access; `USER` redirect; recalculation prompt on leaving (A.5).

### F.3 Deviations from Angular (complete list)

| # | Deviation | Why |
|---|---|---|
| **D-1** | Writes (save, delete, blending, upload) succeed only when the body `status` is 200; error toasts otherwise | B.3 |
| **D-2** | Recalculate prompt ported with an always-sent date; logout clears the flag | B.4 / GS-1 |
| **D-3** | Fugitive "Existing Equipment" sub-headers follow the data (Capacity, Recharged) | B.6 |
| **D-4** | Process composition cell shows each row's own components | B.9 |
| **D-5** | Dependent option lists follow each row's own selection | B.11 |
| **D-6** | Custom fuel: saved name kept; leaving "custom" clears its data; float tolerance on the total | B.13 |
| **D-7** | Site picked in the title row with inaccessible sites greyed out; default = first accessible site; URL-synced | by instruction, B.14 |
| **D-8** | Tag dialog: trash removes its own row, never leaves zero rows, message "Select a tag in every row." | B.18 |
| **D-9** | Blending save uses the card's own ids, per-field change check, inputs disabled without access | B.10 |
| **D-10** | After an Excel upload the tab refetches; downloaded file is named "Process Emission Entry Sheet.xlsx" | B.8 |
| **D-11** | `isEditing` / UI-only fields are not posted back; numeric inputs are posted as numbers (Stationary) | B.18 |
| **D-12** | Loading spinner / error + Retry per tab | UX |
| **D-13** | Mobile blending list loads after the rows (the GET creates missing rows, Angular raced it) | B.12 |
| **D-14** | Layout, tabs, tables and dialogs use the app's theme tokens and shared components (no handoff was supplied; styled like the Emission Dashboard / Edit-Enter-Data cards) | design |

## G. Status & verification

| Item | State |
|---|---|
| Route, sidebar entry, site filter in title row, tabs | Done |
| Stationary / Mobile / Process / Fugitive / Production tabs, dialogs, Excel menu, blending | Done |
| Recalculate-on-leave prompt (also Setup's Equity Share change) | Done |
| `npm run build` | Passes |
| ESLint / Prettier on new and changed files | Clean (pre-existing CRLF files elsewhere in `src/` still report prettier errors; untouched) |
| **Browser test against a live backend** (each tab: load, add, edit, save, delete; custom fuel; equipment dialog on a plant table; Excel upload/template; blending; greyed-out sites; `USER` redirect; leave page → recalc prompt) | **Not done — must be done before release** |
| Side-by-side with Angular on real data | Not done |

Suggested manual checks: (1) open `/GHG_setup/emission-scope-one` → first accessible site is selected and written to the URL; inaccessible sites are grey in the dropdown; (2) each tab loads its cards; a site with plants shows the site table first, then each plant; (3) Stationary: Add → fill → pick a custom fuel (dialog opens) → Save → reload shows the custom name; (4) tag dialog: two tags + `1+2`, Save → cell shows the expression; (5) Mobile: change Fuel → vehicle types narrow; change Input Type → units narrow; edit Ethanol % → saved; (6) Fugitive: header reads Capacity/Recharged under Existing; numeric cells are not editable; (7) Process: composition dialog total > 1 → "Total should not exceed 1"; (8) delete a saved row → confirm → gone; (9) after a save, navigate to another page → "Recalculate?" with the baseline-year start date; No → nothing; (10) a `USER` login → redirected to the landing page; (11) a user with one writable site sees write controls only there.
