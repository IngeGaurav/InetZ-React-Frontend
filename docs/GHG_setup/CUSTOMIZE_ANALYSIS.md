# GHG Setup → "Customize" tab — Analysis, React Implementation & Backend Backlog

> Angular route: `#/dashboard/customize` (lazy `CustomizeModule`; the same module also serves `#/dashboard/customize/master-data`, the separate **Master Data** tab — not part of this document).
> React route: **`/GHG_setup/customize`**. Parent doc: [README.md](README.md).
> Angular: `CustomizeViewComponent` (`InetZ Frontend/InetZ-Frontend/src/app/customize/customize-view/`).
> Backend: `CustomiseController` (`@RequestMapping("customise")`) → `EmissionServiceImpl.getDataForCustomise / saveDataForCustomise`; `DecarbController` (`general/getRunDetails`, `general/getRunDate`, `general/progress`, `general/completeSetup`).
> React: `src/pages/ghgSetup/customize/` (+ `src/services/customizeService.js`). **Implemented — see Section F.**
> Same format as the other tab docs.
>
> **How to read this document:** **A** what Angular does · **B** problems found (B.1 answers *why the three buttons cannot be seen in production*) · **C** backend backlog `CU-BE-*` · **D** frontend work list `CU-FE-*` · **E** decisions · **F** implemented + deviations · **G** status & verification.
>
> **Why this page matters:** it is where the **default emission factors** of every emission source are listed next to **custom factors** that override them in the calculation, and where a **full recalculation** is started. Saving here changes calculated results; "Recalculate Emissions" deletes and rebuilds calculation history.

---

## A. Current (Angular) Implementation

### A.1 Routing, sidebar, access

- `app-routing.module.ts`: `dashboard` → child `customize` → lazy `CustomizeModule` → `CustomizeRoutingModule` (`path: ''` → `CustomizeViewComponent`, `path: 'master-data'` → `MasterDataComponent`). `AuthGuard` only checks a token (role list not enforced).
- **Sidebar** (`dashbaord.json`): `Customize` (`cutomize.png`, breadcrumb "GHG Inventory Setup"), no sub-menu.
- **No role redirect in the component** (unlike Scope 1). Role matters in one place: the third button needs `hasDashboardAccess()` (role ≠ `USER`). The landing page hides the whole "GHG Setup" tile from `USER`.
- The page is **not per site** — it lists every emission source of every site the user can write to, with filters.

### A.2 Page structure

One card: an optional **progress bar**, then a single PrimeNG table (`scrollable`, `scrollHeight = calc(100vh - 180px)`, `dataKey = "tag"`), then a right-floated row of three buttons, then a (hidden) date dialog.

- **Table — 14 columns** (two-row header): `ID/Tag` · `Description` · `Site ▾` · `Plant ▾` · `Fuel ▾` · `Type ▾` (the four `▾` have an "All" filter `<select>` inside the header cell) · **Default Factor**: `CO2 CH4 N2O CO2e` (read-only) · **Custom Factors**: `CO2 CH4 N2O CO2e` (click-to-edit number cells). Every header has a help tooltip (verbatim texts in `customizeData.js`; the custom-factor one lists the expected units per database: IPCC kg/tonne & kg/TJ, DEFRA kg/tonne & kg/mmBTU, EPA kg/short ton & kg/mmBTU for CO2, g/short ton & g/mmBTU for CH4/N2O).
- **Row content**: tag names (a stored tag list is shown joined by `+ `), description, site, plant, fuel (`custom` → "Custom"), type with its first letter capitalised, the default factors and the four custom factors.
- **Number display** (`getFormattedValue`): a value with more than 4 decimals is shown with 5; otherwise shown only when **> 0** — zero, negative and missing values show as **blank**.
- **Filters**: Site options = sites the user can write to; choosing a site (a) filters `site contains <name>` and (b) rebuilds the Plant / Fuel / Type lists from that site's rows. Plant / Fuel / Type filter by `contains`. Filters combine (AND).
- **Buttons** (`.action-btns`, `float: right`): **Print Input** · **Save Data** (label "Please wait..." while saving) · **Recalculate Emissions** — shown only if `hasDashboardAccess()` **and** no calculation is in progress (`!showProgress`); its label is **"Complete Setup"** when no run exists yet (`general/getRunDetails` answers 400).
- **Progress**: `general/progress` is read on load and polled every 4 s while the value is **< 98**; the bar is shown while it is < 98.

### A.3 Backend APIs used

| # | Call | When | Purpose |
|---|---|---|---|
| 1 | `GET customise` | load | the rows (below) |
| 2 | `GET general/site` | load | site filter options (client keeps `isWriteAccess` sites) |
| 3 | `GET general/getRunDetails` | load | 200 "done" if a run exists, 400 "failed" if not → button label |
| 4 | `GET general/getRunDate` | load | default date for the dialog — **returns 1 Jan of the organisation's baseline year** (`DecarbServiceImpl.getRunDate`), not the last run |
| 5 | `GET general/progress` | load + poll | 0–100 |
| 6 | **`POST customise`** | Save Data | body = **the whole table** (all rows with the typed custom factors) |
| 7 | **`GET general/completeSetup?date=`** | Recalculate | **deletes `calculation_history`, `decarb_raw_data`, `output_data` from `date` and restarts the calculation** |

### A.4 Backend: controller → service → SQL

- `GET /customise` (`getDataForCustomise(token)`): reads the **logged-in user's** `userSiteAccessDetails`, keeps entries with `access`, and builds `site_id IN (<those ids>)`; then runs one big query per emission type (stationary, custom-fuel stationary, mobile, process, fugitive, electricity, steam) joining `emissions_*` to `site`, `plant`, `dropdown_field` (fuel name) and the **default emission factors** (`emission_factors_ipcc` / state & country factor tables) for the organisation's emission-factor database. Mass-basis (`Flow`) vs duty-basis stationary rows pick different factor columns. A user with no access entries → `getUserSiteAccessDetails()` is `null` (NPE) or `IN ()` (SQL error).
- `POST /customise` (`saveDataForCustomise`): per type, per row, `UPDATE emissions_<type> SET custom_co2=…, custom_ch4=…, custom_n2o=…, custom_co2e=… WHERE id=…` built by string concatenation of the (typed `Double`/`Integer`) values; every exception is printed and swallowed; the endpoint always answers `200 success`. `f.getType()` is dereferenced without a null check.
- `completeSetup`: see SCOPE_ONE_ANALYSIS A.4 — destructive and non-atomic.
- Calculation: a non-null `custom_*` value replaces the default factor for that row in the background run.

### A.5 Frontend business logic

- Load: rows, sites, run details, run date, progress — all unsequenced in `ngOnInit`.
- **Save Data**: `POST customise` with `table.rows` → toast "Data saved successfully." The table is not reloaded.
- **Recalculate / Complete Setup**: opens a dialog "Select {label} Date" (calendar, max today, default `getRunDate`); its button → a confirm dialog "Are you sure you want to proceed?" → `completeSetup(date)` → toast "Setup completed successfully." → re-check progress → navigate to `/landing-page`.
- **Print Input**: opens a new window with the table's HTML (including the filter dropdowns and the rendered values), the logo and "GHG Inventory Setup", and calls `print()` on load.
- Saving here does **not** set `isChangesDetected`, and the component has no `ngOnDestroy` prompt — recalculation happens only by pressing the third button.

---

## B. Problems found — impact, frontend handling, backend follow-up

IDs are referenced from C/D (`CU-BE-n`, `CU-FE-n`).

### B.1 The three action buttons sit below the fold — *Layout bug, High (this is the "buttons are not visible" question)*
- **What the code says.** `Print Input` and `Save Data` are **always rendered**; `Recalculate Emissions` is rendered only when the role is not `USER` **and** `showProgress` is false (progress ≥ 98). So when *none* of them can be seen the cause is layout, not logic. The buttons are in a `float: right` block **after** a table whose body is `calc(100vh - 180px)` tall, but the table starts far below the top of the viewport: nav bar **46 px** + page padding **16 px** + `.table-layout { margin-top: 50px }` + progress-bar wrapper **5 px** + the two-row table header (~80 px) = ≈ **197 px** above the body, i.e. the table alone ends ≈ **17 px past the bottom of the screen**, and the buttons (+15 px margin) are further down. They are reachable only by scrolling the **page** — but the mouse wheel over the table scrolls the table body, and the page scrollbar is at the far edge, so users never find them. (Reasoned from the SCSS/HTML; not measured in the browser — open devtools on production and check that `.action-btns` exists and sits below `100vh`.)
- **Impact:** users cannot Save custom factors or start a recalculation from this page without hunting for them.
- **React (deviation D-2):** the table card fills the available height and scrolls **inside**; the action bar is part of the card, pinned under the table — always visible, at any window size. The third button's rules are unchanged (role ≠ `USER`, no run in progress); it is the only one that can legitimately be hidden.
- **Later — CU-FE-1:** none needed; keep the pinned bar for any future page with actions under a long table.

### B.2 `getRunDate` is misnamed; the default recalculation date is the baseline year — *Correctness / UX, Medium*
- **Angular / backend:** `general/getRunDate` returns `LocalDate.of(<baselineYear>, 1, 1)`. Every date picker that defaults from it (this page, the "recalculate?" prompt, the Excel upload dialog) therefore starts at **1 January of the organisation's baseline year**, and pressing "Recalculate" with the default rebuilds **all history since then**.
- **Correction of earlier documents:** the Scope 1 / Setup / README texts and code comments written before this check called it "the last run date" and drew conclusions from that; they have been corrected (see `decisions.md`, 2026-11-03).
- **React:** reads it exactly as Angular; the picker shows the date so the user can choose a later start. **Backend — CU-BE-1:** rename it (`getBaselineStart`) or return the true last run date from `decarb_run_detail`; the UI should offer both "from baseline year" and "from last run".

### B.3 Recalculation is destructive and non-atomic — *Data integrity, High*
- Same as `SCOPE_ONE_ANALYSIS.md` B.4: `completeSetup` deletes history from the date before the recalculation has succeeded, swallows errors and answers success. **React:** body status is checked; the confirm step is kept; the pending-recalculation flag is cleared after a successful start (D-7). **Backend — SC1-BE-4.**

### B.4 Save posts the whole table, swallows errors, and has no authorisation — *Security / data integrity, High*
- Every Save sends **every** row (hundreds, with their default factors) although only the custom columns can change; the backend updates row by row inside `try/catch` and always answers `200 success` — a failed row is silently skipped. There is **no check** that a posted `id` belongs to one of the user's sites (the GET is limited to the user's sites, the POST is not), and any role can call it. A row with `type: null` throws `NullPointerException` before anything is saved.
- **React:** body status is checked (D-1), but the request is identical (parity); the payload is built from the server rows plus the user's edits (empty → `null`, otherwise a number). **Backend — CU-BE-2:** accept only `{type, id, customCo2…}` for changed rows, verify site access per row, return per-row results. **Later — CU-FE-2:** send only changed rows once the backend supports it.

### B.5 Saving custom factors does not offer a recalculation — *UX / correctness, Medium*
- Custom factors only affect results after a recalculation, yet Save does not flag "changes detected" and this page has no leave-prompt, so the user must remember to press the third button (which is itself easy to miss — B.1). **React:** parity. **Later — CU-FE-3:** flag changes after a successful Save so leaving the page offers the recalculation (one line: `markChangesDetected()` + `requestRecalcPrompt()` on unmount), needs approval.

### B.6 Filters: substring match, stale lists, no reset — *Frontend bugs, Medium*
- Filters use `contains`, so choosing fuel "Gas" also shows "Natural Gas"; after choosing a site the Plant/Fuel/Type **selections** keep their old values although their lists changed; and returning the Site filter to "All" refreshes only the Plant list — Fuel and Type keep the previous site's lists. The Site `<select>` also reuses `id="site"` for the other three.
- **React (deviation D-3):** exact match; all three lists follow the chosen site (or all rows for "All"); changing the site resets Plant/Fuel/Type to "All".

### B.7 Zeros and negatives are hidden — *Display bug, Medium*
- `getFormattedValue` returns blank for `0`, negatives and missing values, so a **custom factor of 0** (a legitimate "zero emission" override that the backend stores and uses) looks identical to "no override"; the same applies to default factors of 0.
- **React:** default-factor columns keep Angular's display rule (parity); the editable custom inputs show the real value (so a saved 0 is visible); the printout shows raw custom values (D-6). **Later — CU-FE-4:** distinguish "0" from "empty" everywhere.

### B.8 Server-side data selection — *Backend, Medium*
- The GET depends entirely on the caller's `userSiteAccessDetails`: a user with none (e.g. a `SUPER_ADMIN` whose access list is empty although the UI treats SUPER_ADMIN as having access to every site) gets an NPE / invalid `IN ()` query and an empty page. The stationary query contains a stray backtick in `t5.n2`otonne` (it works in production, so the database tolerates it — verify), joins factors with `WHERE t5.emission_type=…` (rows whose fuel has no factor row vanish from the list), and builds SQL by concatenation. Row ids are unique only **within a type**, but PrimeNG's `dataKey="tag"` (non-unique) is used as the row identity.
- **React:** row identity is `type-id`. **Backend — CU-BE-3:** null-safe, parameterised queries; define what SUPER_ADMIN sees.

### B.9 No role gating for editing — *Access, Low–Medium*
- Any role that reaches the page (a `USER` only by typing the URL) can edit and Save; only the recalculate button is role-gated. **React:** same (parity). **Backend — CU-BE-2.**

### B.10 Print — *UX, Low*
- Angular prints the on-screen table including the filter dropdowns and relies on a pop-up. **React (D-6):** builds a clean printable page of the rows currently shown (filters applied) with raw custom values, the logo and the title, HTML-escaped; if the browser blocks the pop-up a toast says so.

### B.11 Minor — *Low*
- Five requests fire unsequenced; Angular loads `getRunDate` into a variable named `selectedDate` that is also used by Save (it is not); the progress bar's colour is overridden with a hard-coded navy; `printTable` has duplicated CSS blocks; `getCustomizeData` mutates the response arrays; after Save the table is not reloaded (so server-side normalisation is not reflected until reload).

---

## C. Backend backlog

| ID | Priority | Item | Acceptance test |
|---|---|---|---|
| **CU-BE-1** | Medium | `getRunDate` returns the baseline-year start; rename it or return the real last run (and offer both) | the endpoint's name matches its value |
| **CU-BE-2** | **High** | `POST customise`: accept only changed rows `{type, id, custom*}`, verify each row's site against the caller's access and role, report per-row failures (non-200), no swallowed exceptions, null-safe `type` | a row of another site → 403; one failing row → error body, others reported |
| **CU-BE-3** | Medium | `GET customise`: null-safe site list (define SUPER_ADMIN), parameterised queries, left-join factors so rows without a factor still appear, remove the stray backtick | user with no access → empty list, not an exception |
| *(see `SC1-BE-4`)* | High | Safe recalculation (`completeSetup`) | — |

## D. Frontend work list (not implemented — needs approval)

| ID | Item | Related |
|---|---|---|
| **CU-FE-1** | *(done — pinned action bar)* | B.1 |
| **CU-FE-2** | Send only changed rows on Save (needs CU-BE-2) | B.4 |
| **CU-FE-3** | Offer a recalculation after a successful Save (flag + leave prompt) | B.5 |
| **CU-FE-4** | Show 0 distinctly from "no value" in the default and custom columns | B.7 |
| **CU-FE-5** | Unsaved-edits indicator / warn on leaving with unsaved custom factors | — |

## E. Decisions

| # | Decision | Status |
|---|---|---|
| E.1 | Route `/GHG_setup/customize`; **Master Data** (`customize/master-data`) is a separate tab, ported later. | Taken |
| E.2 | Filters move from the header cells into a toolbar above the table (Site / Plant / Fuel / Type dropdowns + a "n of N sources" counter). | Taken |
| E.3 | The 4 + 4 factor columns are flat single-title columns ("Default CO2" … "Custom CO2e") with the group help text on the first of each — no merged header (same as Fugitive / Scope 2). | Taken |
| E.4 | Plain themed table, not DataGrid (sticky header inside a flex-filling card, always-visible inputs; same reasoning as `SCOPE_ONE_ANALYSIS.md` E.2). | Taken |
| E.5 | Parity first (`CLAUDE.md`): B.4 (whole-table POST), B.5, B.7 (default columns) and B.9 are reproduced and listed, not fixed. | Taken |

## F. React: what is implemented

### F.1 Files

| File | Purpose |
|---|---|
| `src/pages/ghgSetup/customize/CustomizePage.jsx` | Route component: header, progress bar, filter toolbar, scrolling table, **pinned action bar**, recalculation dialogs, print |
| `…/components/CustomizeTable.jsx` | The 14-column table (sticky header, read-only info + default columns, editable custom inputs, centred empty message) |
| `…/hooks/useCustomizeData.js` | Queries (rows, sites, run details, progress with 4 s polling while < 98 %), filters + dependent lists, edit overlay, Save mutation |
| `…/customizeData.js` | Column help texts (Angular's, verbatim), `formatFactor` (Angular's `getFormattedValue`), tag / fuel / type display, `buildPrintHtml` |
| `src/services/customizeService.js` | `getRows`, `saveRows` (checks body status), `hasRun`, `getProgress` |
| `api/endpoints.js`, `constants/queryKeys.js`, `constants/routes.js`, `layouts/DashboardLayout/shellNav.js`, `routes/index.jsx` | Endpoints, keys, route, nav entry (`built: true`) |

### F.2 Behaviour reproduced from Angular

14 columns with their help texts; tag/fuel/type display rules; Angular's number display for the default factors; site filter limited to writable sites; Plant/Fuel/Type lists following the site; editable custom factors (empty → `null` on save); Save posts the whole table; the third button's rules (role ≠ `USER`, hidden while a run is in progress, "Complete Setup" when no run exists); progress bar and 4 s polling while < 98 %; the two-step recalculation (date → "Are you sure you want to proceed?") with the default date from `getRunDate`, then toast and navigation to the landing page; Print Input.

### F.3 Deviations from Angular (complete list)

| # | Deviation | Why |
|---|---|---|
| **D-1** | Save / recalculation succeed only when the body `status` is 200 | SC1 B.3 |
| **D-2** | Card fills the page height, the table scrolls inside it and the **action bar is pinned under it** — the three buttons are always visible | B.1 |
| **D-3** | Filters in a toolbar; exact match; lists follow the site; changing the site resets Plant/Fuel/Type | B.6 |
| **D-4** | Custom-factor cells are always inputs (Angular: click to edit) | simpler, discoverable |
| **D-5** | Flat single-title factor columns | E.3 |
| **D-6** | Print builds a clean page of the visible rows with raw custom values (HTML-escaped) | B.7 / B.10 |
| **D-7** | After a successful recalculation start the pending "recalculate?" flag is cleared | avoids asking again |
| **D-8** | Buttons styled by weight: Print outlined, Save primary, Recalculate tonal | design |
| **D-9** | Row identity is `type` + `id` | B.8 |
| **D-10** | Loading spinner / error + Retry for the table | UX |

## G. Status & verification

| Item | State |
|---|---|
| Route, nav entry, page, filters, editable custom factors, Save, recalculation, print, progress | Done |
| `npm run build` / ESLint / Prettier on new and changed files | Pass / clean |
| **Browser test against a live backend** (rows load; filters; edit + Save + reload; progress bar and hidden recalculation button during a run; "Complete Setup" label on a fresh database; recalculation flow; print; **action bar visible at 100 % and 125 % zoom**) | **Not done — must be done before release** |
| Verify B.1 in the production Angular app (devtools: `.action-btns` below `100vh`) | Not done |
| Side-by-side with Angular on real data | Not done |

Suggested manual checks: (1) open `/GHG_setup/customize` → the three buttons are visible under the table without scrolling; (2) pick a Site → Plant/Fuel/Type lists narrow; switch the Site → they reset; (3) type a custom CO2 on a row, Save → success toast; reload → the value is back; (4) clear a custom value, Save → it comes back empty; (5) "Print Input" → a print preview with the visible rows; (6) while `general/progress` < 98 the bar shows and the recalculation button is hidden; (7) Recalculate → date dialog (default = 1 Jan of the baseline year) → "Are you sure…?" → Yes → toast + landing page; (8) `USER` (by URL): no recalculation button.
