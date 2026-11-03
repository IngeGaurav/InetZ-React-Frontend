# GHG Setup → "Scope 2 Emissions" tab — Analysis, React Implementation & Backend Backlog

> Angular route: `#/dashboard/emission-scope-two?siteId=<id>&siteName=<name>` (lazy `EmissionScopeTwoModule`, child of the Angular "dashboard" = GHG Setup section).
> React route: **`/GHG_setup/emission-scope-two`** (`?siteId=&siteName=`). Parent doc: [README.md](README.md). Sister doc: [SCOPE_ONE_ANALYSIS.md](SCOPE_ONE_ANALYSIS.md) — everything that is the same there (site/plant cards, row edit mode, dialogs, recalculate prompt, write-status checks) is **not repeated**; read its sections A.1/A.2/A.5, B.2–B.5 and E first.
> Angular: `EmissionLayoutComponent` (`InetZ Frontend/InetZ-Frontend/src/app/emission-scope-two/`) hosting `ElectricityComponent` and `SteamComponent`, plus `EmissionFactorDialogComponent` (steam "Yes") and the shared `EmissionFactorFormComponent` (steam "No") and `TagModalComponent` (steam mode with the enthalpy helper).
> Backend: `EmissionsController` → `EmissionServiceImpl` (`createEmision` / `getEmission` / `deleteEmission`, `type = electricity | steam`); `DecarbController` (`general/countryState`, `general/calculateEnthalpy`); row models `EmissionsElectricity`, `EmissionsSteam` (+ `SteamDirectLine*Model`).
> React: `src/pages/ghgSetup/scopeTwo/` on the shared shell `src/pages/ghgSetup/EmissionScopePage.jsx` (+ the Scope 1 table, hook and dialogs). **Implemented — see Section F.**
> Same format as the other tab docs.
>
> **How to read this document:** **A** what Angular does · **B** problems found · **C** backend backlog `SC2-BE-*` · **D** frontend work list `SC2-FE-*` · **E** decisions · **F** implemented + deviations · **G** status & verification.
>
> **Why this page matters:** these rows are the **purchased electricity and steam** inputs of every Scope 2 number (location- and market-based). The country / grid chosen here selects the emission-factor table row used by the calculation, and a mistake silently changes reported Scope 2 results on the next recalculation.

---

## A. Current (Angular) Implementation

### A.1 Routing, sidebar, access

Identical to Scope 1 (SCOPE_ONE A.1): `dashboard` → child `emission-scope-two` → lazy module → `EmissionLayoutComponent`; sidebar entry **Scope 2 Emissions** (`dashbaord.json`) with a per-site sub-menu (`siteId`, `siteName` query params; first writable site on a parent click; "You don't have access to this site." otherwise). The `USER` redirect to `/landing-page` is **only in Scope 1's component — `EmissionLayoutComponent` has no such check** (B.15), but the landing page's "GHG Setup" tile is hidden for `USER`. `isWriteAccess(siteId)` gates every write control exactly as in Scope 1. The component's `ngOnDestroy` runs `recalculatePopup()`.

### A.2 Page structure

Two tabs, each created only while active: **Electricity Emission** and **Steam Emission** (help tooltips verbatim in `scopeTwoData.js`). Each shows one card per site/plant with an Add button (enabled when the top row is complete) and a row-edit-mode table (same mechanics as Scope 1).

| Tab | Columns (✎ editable in edit mode) | Required to save | Add enabled when top row has |
|---|---|---|---|
| **Electricity** | ID/Tag ✎(tag dialog) · Description ✎ · *Equipment Type ✎ (plant tables only; "custom" → name dialog)* · **Country ✎** · **Grid ✎** · Purchased Quantity ✎ (`1.2-2`) · UOM ✎ · Emission Method ✎ · **Market-based factors, kg/kWh: CO2 ✎ CH4 ✎ N2O ✎ CO2e ✎** · Actions | tag, description, country, UOM, emission method | those five **and** all four market factors non-`''` |
| **Steam** | ID/Tag ✎(tag dialog **with steam-enthalpy helper**) · Description ✎ · *Equipment Type ✎ (plants)* · Purchased Quantity ✎ · UOM ✎ · **Direct Line Factors Available (Yes/No) ✎ + eye** · Emission Method ✎ · Market-based CO2 / CH4 / N2O / CO2e ✎ · Actions | tag, description, direct-line answer, emission method, UOM | those five **and** all four market factors |

**Country / Grid (Electricity).** Country options = `general/dropdown?type=Country`; Grid options = rows of `general/countryState` whose `country` equals the selected country's **name** (`state` is the grid name). Choosing a country clears the grid. Defaults for a new row: the **site's** table uses the organisation's country (`general/organisation`.`county`); a **plant's** table copies country and grid from the **last row of the site table**. On save, a country with no grids gets `state = ''`.

**Steam dialogs.** *Yes* → "Direct Line Emission Factors, kg/kWh Steam": one row of CO2 / CH4 / N2O / CO2e typed in (the CH4 value is stored under the key **`ch2`** — the name the backend reads), with an optional "Select Default Emission Factor" copy from another site-level "Yes" row; stored as `streamData = JSON.stringify({co2, ch2, n2o, co2e})`. *No* → "Steam Emission Factor Calculation Form": rows of Steam Source · Fuel Used · Steam Capacity (in the row's UOM) · Steam Temperature °C · Steam Pressure kg/cm²g · Power Output MWh · Steam Effn % (default 80) · Power Effn % (default 35); rows can be added (when the last is complete) but **never deleted**; OK stores `streamData = JSON.stringify(rows)`; again with an optional copy from another site-level "No" row. Choosing Yes/No in the dropdown opens the matching dialog immediately; the eye icon reopens it.

**Tag dialog, steam mode.** Same as Scope 1 plus a block "Steam Temperature °C / Steam Pressure kg/cm²g → Calculate Enthalpy → Enthalpy (kcal/kg) with a copy icon" (`GET general/calculateEnthalpy`), to paste the result into the expression.

### A.3 Backend APIs used

| # | Call | Purpose |
|---|---|---|
| 1 | `GET emissions/electricity/{siteId}` · `GET emissions/steam/{siteId}` | rows per site/plant (also writes blending rows — SC1 B.12) |
| 2 | `GET general/dropdown?type=Country` | countries (electricity) |
| 3 | `GET general/countryState` | all grid rows (`SELECT * FROM state_emission_factor`) |
| 4 | `GET general/dropdown?tabName=Electricity` / `Steam` | emission methods, UOMs, equipment types |
| 5 | `GET general/dropdown?tabName=Stationary` · `…Steam` | fuels / steam sources for the steam form |
| 6 | `GET general/organisation` | default country (electricity) |
| 7 | `GET general/masterTags` | tag dialog |
| 8 | `GET general/calculateEnthalpy?temperature=&pressure=` | steam tag dialog |
| 9 | **`POST emissions`** (`type: electricity | steam`) · **`DELETE emissions/{id}/{type}`** | the writes |
| 10 | `GET general/completeSetup?date=` | recalculation (SC1 A.3 #12) |

### A.4 Backend: controller → service → SQL / calculation

- **Save (electricity).** Insert: `save(...)`, then — **when a country is set — `UPDATE emissions_electricity SET country='<country>' WHERE site_id=<site>` for every row of the site (plants included)**, and the same for `state`. Update of a **site-level** row (`plantId` null): the country/grid of *that row* are rewritten with separate raw `UPDATE … SET country='…' WHERE id=…` statements before `updateData`; the grid condition (`isEmpty(new) || isNotEmpty(old) || differs`) is true in almost every case. After `updateData` a second statement rewrites `co2, ch4, n2o, co2e` from the posted values (the generic update skips null fields, so this is how a market factor can be cleared). Country/grid strings are **concatenated into the SQL** (B.1).
- **Save (steam).** `updateData` excluding the calculated/market columns, then the same `co2/ch4/n2o/co2e` rewrite.
- **Calculation** (`calculateExpression` → `calculateEmissionFactor`, background run): the tag expression is evaluated by the GraalVM JS engine (SC1 B.2). *Electricity:* market-based `co2e = qty(kWh) × factor × share ÷ 1000`; location-based from `state_emission_factor` (when a grid is set) else `country_emission_factor`, `× share ÷ 1 000 000`; `customCo2e` overrides. `uom`, `country`, `equipmentType` are looked up with `Integer.parseInt(<stored string id>)`. *Steam:* "No" → parses `streamData` as a list of `SteamDirectLineNoModel`, derives enthalpy from temperature/pressure (a saturation-temperature polynomial, duplicated in `getEnthalpe` and `calculateEnthalpy`), boiler duty = steam × enthalpy ÷ efficiency, then × the fuel's emission factor; "Yes" → parses `SteamDirectLineYesModelEmpty` (`co2, ch2, n2o, co2e` as strings) and uses `Double.valueOf`.
- `share` = the site's equity share (or the organisation's) applied to every Scope 2 result.

### A.5 Frontend business logic

- Dependent grid list: one page-level `stateList`, rewritten on country change and on grid-dropdown focus (shared by all rows).
- `addRow` for a plant reads `tables[0].rows[last]` (assumes table 0 is the site; crashes if the site table is empty and the country is undefined).
- Save: validate → `POST emissions` with the whole row (`type` set at save) → "Data saved successfully" (always) → re-GET. Delete: confirm → `DELETE` (saved row) or local removal.
- Steam keeps a deep copy of the response (`tablesCopy`) to build the "default emission factor" lists from the **site-level** rows that already carry stream data.
- `ngOnDestroy` → recalculation prompt (shared with Scope 1).

---

## B. Problems found — impact, frontend handling, backend follow-up

Problems that are the **same as Scope 1** — SQL injection in `general/dropdown` (SC1 B.1), `eval` of the user expression (SC1 B.2 — all six emission models), failed writes reported as success (B.3), recalculation only via a destructive prompt (B.4), no server-side authorisation (B.5), `GET emissions/…` writes data and compares boxed `Integer`s with `==` (B.12), dropdowns pinned to the IPCC database (B.16), deleted rows keep their history (B.17), weak row validation (B.15) — apply here unchanged and are handled the same way. Backlog items `SC1-BE-1 … 5, 8, 9, 10` therefore cover Scope 2 as well. New or specific findings:

### B.1 SQL injection in the electricity save (country / grid) — *Security, High*
- `EmissionServiceImpl.createEmision` builds `UPDATE emissions_electricity SET country='" + em.getCountry() + "' …` and `SET state='" + em.getState() + "' …` by string concatenation from the posted row (insert and update paths).
- **Impact:** any authenticated client can run SQL through the `country`/`state` fields of `POST /emissions`. **React:** posts the grid exactly as picked from the list; cannot mitigate. **Backend — SC2-BE-1:** bind parameters (or, since the strings are looked up by id, store ids). *Test:* `state = "x'; DROP …"`.

### B.2 Country / grid are rewritten across all of a site's rows — *Data integrity, High*
- On **insert**, the new row's country and grid are copied onto **every** electricity row of the site (plants included). On update of a site-level row only that row's values are rewritten, and the grid condition is almost always true. Adding one row with a different country therefore changes the location-based factors of the site's other rows on the next recalculation, with no warning.
- **React:** reproduces the request exactly (parity). **Later — SC2-FE-1:** tell the user ("this applies to all electricity rows of the site"); **SC2-BE-2:** decide the intended scope (per site vs per row) and make the backend match.

### B.3 Market vs location factor units look inconsistent — *Correctness, High (needs domain owner)*
- Market-based factors are entered in **kg/kWh** (column title) and the backend computes `qty × factor × share ÷ 1000`; the location-based factors from the country/grid tables are divided by **1 000 000** for the same quantity. Either the tables are in a different unit (g/kWh vs kg/kWh) or one of the two divisors is wrong; the steam "Yes" path also uses `÷ 1000`. Reading of the code only — not checked against the source tables.
- **Impact:** a factor-unit mistake is a 1000× error in reported Scope 2 emissions. **React:** none possible. **Backend — SC2-BE-3:** confirm units with the sustainability owner, write unit tests with a worked example, document the unit of each table.

### B.4 Steam "No" can be saved with no calculation form — *Validation, Medium–High*
- Choosing "No" opens the form, but closing it and saving is allowed: `streamData` stays empty, and the calculation does `new Gson().fromJson(streamData, List)` → `null` → `NullPointerException` (swallowed in the background run) so the row silently yields no result. The "Yes" path likewise does `Double.valueOf(item.getCo2e())` on an empty string; efficiency `0` divides by zero; ids go through `Integer.parseInt`.
- **React:** parity (the same rule: no check). **Later — SC2-FE-2:** require at least one complete form row for "No" and at least one factor for "Yes"; **SC2-BE-4:** validate `streamData` on save and make the calculation null-safe.

### B.5 The CH4 key is spelled `ch2` — *Contract, Low*
- The "Yes" dialog stores CH4 under `ch2` (`SteamDirectLineYesModelEmpty.getCh2`). **React:** keeps the key (commented in `EmissionFactorDialog.jsx`) — renaming it breaks existing rows and the calculation. **Backend — SC2-BE-5:** accept `ch4` as well (then migrate).

### B.6 Steam emission-factor form: no row delete, no validation on OK, shared data — *Frontend bugs, Medium*
- Rows can only be appended (the delete button is commented out), OK accepts incomplete rows, and picking a default factor replaces the rows with **the same object references** as the copy the page keeps (later edits mutate the source). Default lists are built only from **site-level** rows and include the row being edited.
- **React:** no delete / no validation (parity); the default copy is a deep copy (D-5). **Later — SC2-FE-3:** row delete, require complete rows on OK.

### B.7 Grid list leaks between rows; crash when no default country — *Frontend bugs, Medium*
- One page-level `stateList` is rewritten whenever any row's country changes or any grid dropdown is focused, so another row can offer the wrong grids; for a plant's first row `addRow` reads `siteRows[last]?.country` (undefined when the site table is empty) and `getStateList(undefined)` throws.
- **React (deviations D-2, D-3):** each row's grid options come from **its own** country; a new plant row falls back to the organisation's country; the Grid dropdown is disabled for a country without grids.

### B.8 Add is blocked by the optional market factors — *UX, Low–Medium*
- `canAddRow` requires CO2/CH4/N2O/CO2e `!== ''`, but the help text says that when no factors are entered market-based = location-based. A new unsaved row therefore cannot be followed by another Add until a value (even 0) is typed. **React:** parity. **Later — SC2-FE-4.**

### B.9 Steam enthalpy helper — *Robustness / maintainability, Low–Medium*
- `calculateEnthalpy` is not validated (negative pressure, temperature below saturation use a different branch, non-numeric input) and its polynomial is duplicated in `getEnthalpe`; the dialog shows the result with 6 decimals and relies on the user pasting it into the expression. **React:** same behaviour; a copy button with a toast. **Backend — SC2-BE-6:** one implementation, input validation, documented formula source.

### B.10 `USER` role is not redirected on this route — *Access, Low*
- Unlike Scope 1, `EmissionLayoutComponent` has no `hasDashboardAccess()` check: a `USER` who types the URL gets a read-only page (no site access ⇒ no write controls). **React:** the shared shell redirects `USER` to the landing page, as Scope 1 does (D-7).

### B.11 Minor — *Low*
- Rows post back calculated fields and `isEditing`; `onEditComplete`/`handleEnter`/`saveTags`/`showModal` are dead code; table titles are built with `innerHTML`; the Angular steam table's empty-row defaults ("ABC Purchase", `2102000`, "Residual Mix") are leftover demo data that is never shown; header tooltips for "Emission Method" are missing.

---

## C. Backend backlog (in addition to `SC1-BE-*`, which also cover Scope 2)

| ID | Priority | Item | Acceptance test |
|---|---|---|---|
| **SC2-BE-1** | **High** | Bind parameters for country/grid in `createEmision` | `state` containing a quote is stored literally / rejected |
| **SC2-BE-2** | High | Decide + document whether country/grid are per site or per row; remove the "update every row of the site" statement if per row | adding a row with another country leaves other rows unchanged (or is clearly intended) |
| **SC2-BE-3** | **High** | Confirm the units of market and location factors; fix the `÷1000` / `÷1 000 000` mismatch if wrong; unit tests with worked examples | a 1 kWh row with factor 1 kg/kWh gives 0.001 t |
| **SC2-BE-4** | High | Validate `streamData` on save; null-safe, division-safe steam calculation | steam "No" with empty form → 400, not a silent NPE |
| **SC2-BE-5** | Low | Accept `ch4` for the direct-line CH4 key | both keys work |
| **SC2-BE-6** | Low | One enthalpy implementation + input validation | pressure −1 → 400 |
| **SC2-BE-7** | Medium | Null-safe `Integer.parseInt` on stored ids (`uom`, `country`, `equipmentType`, `steamSource`, `fuelUsed`) | a missing id does not abort the whole run |

## D. Frontend work list (not implemented — needs approval)

| ID | Item | Related |
|---|---|---|
| **SC2-FE-1** | Warn that a country/grid change applies to all electricity rows of the site | B.2 |
| **SC2-FE-2** | Steam: require complete stream data for "Yes" / "No" | B.4 |
| **SC2-FE-3** | Steam form: delete row, validate complete rows on OK | B.6 |
| **SC2-FE-4** | Don't block Add on the optional market factors | B.8 |
| **SC2-FE-5** | Show the location-based factor that will be used (country/grid) next to the market factors | B.3 |

## E. Decisions

| # | Decision | Status |
|---|---|---|
| E.1 | Route `/GHG_setup/emission-scope-two`; site in the title row (shared shell with Scope 1); sidebar entry is a plain link. | Taken |
| E.2 | Reuse Scope 1's `EmissionTable` / `useEmissionTab` / dialogs; Scope 2 only adds its own tabs, two steam dialogs, the enthalpy block and the country/grid logic. | Taken |
| E.3 | The four "Market Based Emission Factors, kg/kWh" columns are flat single-title columns ("Market CO2, kg/kWh" …) with the shared help text on the first — no merged two-row header (the preference from the Fugitive tab). | Taken |
| E.4 | Parity first (`CLAUDE.md`): B.2, B.4, B.6 (no delete/validation) and B.8 are reproduced and listed, not fixed. | Taken |

## F. React: what is implemented

### F.1 Files

| File | Purpose |
|---|---|
| `src/pages/ghgSetup/EmissionScopePage.jsx` | **New shared shell** (extracted from Scope 1): role redirect, Site dropdown in the title row (inaccessible sites greyed out), tabs with help tooltips, no-access state, access-list loading state, recalc-on-leave |
| `src/pages/ghgSetup/scopeTwo/ScopeTwoPage.jsx` | Scope 2 page: the two tabs on the shell |
| `…/tabs/ElectricityTab.jsx` | Electricity columns, country/grid logic, defaults for new rows, equipment name dialog |
| `…/tabs/SteamTab.jsx` | Steam columns, Yes/No → dialogs, default-factor lists from site-level rows, equipment dialog |
| `…/components/EmissionFactorDialog.jsx` | "Direct Line Emission Factors" (Yes) |
| `…/components/EmissionFactorFormDialog.jsx` | "Steam Emission Factor Calculation Form" (No) |
| `…/scopeTwoData.js` | Angular's tab / column help texts, the market-factor columns, `toNumberOrNull` |
| `scopeOne/components/TagDialog.jsx`, `tabParts.jsx` | Tag dialog gained `showEnthalpy` (temperature, pressure, calculate, copy); `useTagDialog(ctx, { showEnthalpy })` |
| `scopeOne/hooks/useEmissionTab.js` | `template` now receives `(tableIndex, tables)` so Scope 2 can copy defaults from the site table |
| `scopeOne/ScopeOnePage.jsx` | Now a thin wrapper around the shared shell |
| `src/services/emissionsService.js`, `api/endpoints.js`, `constants/queryKeys.js`, `constants/routes.js`, `layouts/DashboardLayout/shellNav.js`, `routes/index.jsx` | `getCountryStates`, `calculateEnthalpy`; endpoints; route; nav entry (`built: true`) |

### F.2 Behaviour reproduced from Angular

Two tabs loaded per site; one card per site/plant, Add rule, row edit mode, all column sets and required/Add rules (A.2); Equipment Type only on plant tables with the "custom" name dialog; country → grid dependency (grid cleared on country change, grid cleared on save when the country has none); default country for a new site row = the organisation's, a plant row copies the site table's last row; Purchased Quantity shown `1.2-2`; steam Yes/No dialogs opening on selection and via the eye, default-factor copy from site-level rows, the `ch2` key, the steam form's default efficiencies (80 / 35) and its append-only rows; tag dialog with the enthalpy helper; delete confirm; write controls only with site access; recalculation prompt on leaving.

### F.3 Deviations from Angular (complete list)

| # | Deviation | Why |
|---|---|---|
| **D-1** | Writes succeed only when the body `status` is 200 | SC1 B.3 |
| **D-2** | Each row's grid options come from its own country; the Grid dropdown is disabled (with a hint) for a country without grids | B.7 |
| **D-3** | A new plant row falls back to the organisation's country when the site table has no rows; the site table is found by `plantId`, not assumed to be index 0 | B.7 |
| **D-4** | Numeric fields are posted as numbers, an empty input as `null` (Angular's number inputs do the same) | contract-safe |
| **D-5** | The steam form's "default factor" copy is a deep copy | B.6 |
| **D-6** | Single-title market-factor columns instead of a merged header | E.3 |
| **D-7** | `USER` is redirected to the landing page (Angular's Scope 2 component did not); site picked in the title row with inaccessible sites greyed out; first accessible site by default; URL-synced | B.10 / by instruction |
| **D-8** | Enthalpy result has a copy button with a confirmation toast; the calculate button needs both inputs | UX |
| **D-9** | Loading spinner / error + Retry per tab; labels on the steam dialogs' buttons ("Cancel"/"OK") unified | UX |

## G. Status & verification

| Item | State |
|---|---|
| Route, nav entry, shared shell with site filter | Done |
| Electricity tab (country/grid, market factors, equipment, tag dialog) | Done |
| Steam tab (Yes/No dialogs, default factors, enthalpy helper, equipment) | Done |
| `npm run build` / ESLint / Prettier on new and changed files | Pass / clean |
| **Browser test against a live backend** (each tab: load, add (site and plant tables), edit, save, delete; change country → grids; Yes and No dialogs and their default-factor lists; enthalpy; recalc prompt; `USER` redirect; greyed-out sites) | **Not done — must be done before release** |
| Side-by-side with Angular on real data; **calculation results** after a save + recalculation compared with Angular | Not done |

Suggested manual checks: (1) open `/GHG_setup/emission-scope-two` → first accessible site, tabs Electricity / Steam; (2) Electricity: Add on the site table → country defaults to the organisation's; pick a country with grids (USA / Canada / Australia) → Grid becomes selectable; switch to a country without grids → Grid disabled; Save; (3) a plant table's Add copies the site table's last country/grid and shows Equipment Type; (4) Steam: choose Yes → the 4-factor dialog opens; No → the calculation form opens (defaults 80 / 35); Cancel keeps the answer; reopen with the eye; (5) Steam tag dialog → temperature + pressure → Calculate Enthalpy → value + copy; (6) after a save, navigate away → "Recalculate?"; (7) a user with one writable site: others are grey.
