# GHG Setup → "Setup" tab — Analysis, React Implementation & Backend Backlog

> Angular route: `#/dashboard` (hash-routed; the default child of the Angular "dashboard" section = **GHG Setup**).
> React route: **`/GHG_setup/setup`** (`/GHG_setup` redirects here). Parent doc: [README.md](README.md).
> Angular: `OrganizationFormComponent` (`InetZ Frontend/InetZ-Frontend/src/app/dashboard/setup/organization-form/`, declared in the lazy `DashboardModule`).
> `AddressDialogComponent` (same folder level) exists but is **dead code** — the address pop-up the page really uses is an inline modal in the component's own template (B.5).
> Backend: `DecarbController` (`@RequestMapping("general")`) → `DecarbServiceImpl` → `DatabaseUtilServiceImpl`.
> React: `src/pages/ghgSetup/setup/` (+ `src/services/ghgSetupService.js`). **Implemented as an exact port with the small, listed deviations in Section F.**
> Same format as `docs/EDIT_ENTER_DATA_ANALYSIS.md`.
>
> **How to read this document**
> - **A** — what Angular does (page, APIs, backend, frontend logic).
> - **B** — every problem found: *Angular → problem → impact → what React does → what to do later*.
> - **C** — backend backlog (`GS-BE-1…`). **D** — frontend work list (not implemented). **E** — decisions. **F** — what is implemented, deviations. **G** — checklist & verification.
>
> **Why this page matters:** it edits the **single `organisation` row** that drives the whole product — the Annual Report header/boundary/equity logic,
> the emission-factor database and GWP version used by every calculation, the baseline year used by Target Setting and the dashboards, and the
> country used to pick default electricity factors. A wrong value here silently changes reported numbers; and **nothing recalculates after a save** (B.3).

---

## A. Current (Angular) Implementation

### A.1 Routing, sidebar, access

- `app-routing.module.ts`: `path: 'dashboard'` → `MainLayoutComponent` (`data.page = 'dashboard'`, `canActivate: [AuthGuard]`) → child `path: ''` → lazy `DashboardModule` →
  `DashboardRoutingModule` (`path: ''` → `OrganizationFormComponent`; `path: 'org-setup'` → `OrganisationSetupComponent`). No params, no resolvers.
- `AuthGuard` only checks that `sessionStorage.token` exists; the declared `only: ['SUPER_ADMIN','ADMIN']` list is **not enforced** (cross-cutting, `docs/backend-context.md`).
- **Sidebar**: `dashbaord.json` → `{ "name": "Setup", "route": "/dashboard", "src": "Setup Icon.png", "breadcrumbTitle": "GHG Inventory Setup" }`.
- **In-page role rule**: `ngOnInit` sends any user for whom `hasDashboardAccess()` is false (role `USER`) to `/landing-page`; the Confirm button is also gated on it.
  The landing page hides the "GHG Setup" tile from `USER`.

### A.2 Page structure (one screen, one form)

A two-column form (label + help tooltip on the left, control on the right), max width 800px. All controls are required unless noted.

| # | Field (control name) | Control | Notes |
|---|---|---|---|
| 1 | Organization Name (`name`) | text | |
| 2 | Address (`address`) | read-only text (first **30 chars of line 1**) + icon button | button opens the address modal (A.5) |
| 3 | Contact Person (`contactPerson`) | text | |
| 4 | Designation (`designation`) | text | |
| 5 | Email (`email`) | `type=email` text | only "required" — no format check (B.7) |
| 6 | Country (`county` [sic]) | dropdown of `general/dropdown?type=Country` (value = id, label = name) | choosing one fills the dial code |
| 7 | Contact Number (`code` + `phone`) | text (dial code, editable, not required) + `type=number` | |
| 8 | Emission Factor Database (`dbType`) | dropdown of `general/dropdown?type=Database` (IPCC / EPA / DEFRA …) | |
| 9 | GWP Version (`gwp`) | dropdown `AR4 / AR5 / AR6` (values `ar4/ar5/ar6`) | |
| 10 | Baseline Year (`baselineYear`) | dropdown, fixed **2015 … 2024** (strings) | B.8 |
| 11 | Organizational Boundary (`boundy` [sic]) | dropdown `Equity / Operational / Financial` | |
| 12 | Equity Share, % (`share`) | text, **only when boundary = Equity**, then required | |
| 13 | Confirm | button, centred | enabled only when the form is **dirty and valid** |

Each label has a help tooltip (verbatim text is in `SetupForm.jsx`, `TIPS`). Validation message everywhere: **"Field is required."**, shown after the field is touched.

### A.3 Backend APIs used

All via `ApiService`, wrapped `{ status, data }` (`ResponseModel`).

| # | Call | When | Purpose |
|---|---|---|---|
| 1 | `GET general/dropdown?type=Database` | `ngOnInit` | database dropdown |
| 2 | `GET general/dropdown?type=Country` | `ngOnInit` | country dropdown; **its callback then triggers #3** |
| 3 | `GET general/organisation` | after #2, and after every save | the form's data (`data` is `null` on a fresh install) |
| 4 | **`POST general/organisation`** | Confirm | the only write; insert if no `id`, update otherwise |

`POST` body = every form control (`name, address, contactPerson, designation, phone, county, dbType, gwp, baselineYear, boundy, share, email, code`) with
`dbType` and `county` cast to `Number`, `address` replaced by `JSON.stringify({addressLine1, addressLine2, city, country, zipCode})`, and `id` added only if the GET returned one.
Response handling: **any truthy response = success** → toast "Data saved successfully" → re-GET the organisation. The body's `status` is never read (B.2).

### A.4 Backend: controller → service → SQL

- `POST /general/organisation` (`saveOrg`): `id > 0` → `databaseService.updateData("organisation", org, "id", ["id"])`; else `databaseService.save(...)` (insert). Any thrown exception → `ResponseModel(400,"error")`, else `ResponseModel(200,"success")`. All in an HTTP 200.
- `updateData` (`DatabaseUtilServiceImpl`): builds `UPDATE organisation SET <col>=? … WHERE id=?` from the object's **non-null** fields (so a field can never be set back to `null`), stamps the audit columns with the logged-in user, runs it and **catches and logs every exception** — so a failed update still lets `saveOrg` return `200 "success"` (GS-BE-1).
- `GET /general/organisation` (`getOrg`): `SELECT * FROM organisation LIMIT 1` — no `ORDER BY` (GS-BE-3).
- `GET /general/dropdown?type=` : `SELECT * FROM dropdown_field WHERE type='<type>'` — **string concatenation** (GS-BE-4).
- `Organisation` model fields: `id, name, address(JSON string), contactPerson, designation, phone(String), county(Integer), dbType(Integer), gwp, baselineYear(String), boundy, share(String), email` + audit columns. There is **no `code` field** — the dial code the UI sends is ignored.
- Nothing is recalculated on save. Calculations read the organisation row at run time (`CalculationServiceImpl`, `EmissionServiceImpl`, `getDropdown`'s factor lookup), so stored results stay as they were until a recalculation is started elsewhere (B.3).

### A.5 Frontend business logic (all in `OrganizationFormComponent`)

- **Loading**: dropdowns → organisation → `setFormValues`: `JSON.parse(address)` into the address sub-form; `address` control = line 1 only; **dial code = the dial code of the *address's* country text** (looked up in a hard-coded 238-row table in the component), set last, so it overrides the Country-dropdown auto-fill.
- **Country change** (`valueChanges`): finds the chosen country in the dropdown list and patches `code` with its table dial code (`undefined` if the name is not in the table).
- **Boundary change**: Equity → show Equity Share and make it required; anything else → hide it, clear its validator **and `reset()` its value**.
- **Address modal** (inline, `addressForm` = line1, line2, city, country, zip — **all required**): OK validates (marks invalid fields dirty if not) → `address` control ← `JSON.stringify(addressForm.value)` → hides. Cancel only hides — the typed values stay in `addressForm`.
- **Submit**: valid → cast + build body (A.3) → POST → toast → if `oldShare` (the share from the last GET) is truthy and differs from the form's share → `EmissionApiService.isChangesDetected = true` → re-GET.
- **ngOnDestroy**: `EmissionApiService.recalculatePopup()` — if the flag is set, a confirm dialog "Configuration changes have been detected. Would you like to recalculate?" with a date picker; "yes" → `GET general/completeSetup?date=<selectedDate>`, success toast "Setup completed successfully."; the flag is then cleared. (B.3.)

---

## B. Problems found — impact, frontend handling, backend follow-up

IDs are referenced from Sections C/D (`GS-BE-n`, `GS-FE-n`).

### B.1 SQL injection in `GET general/dropdown?type=` (and `tabName`) — *Security, High*
- **Angular:** calls it with the fixed values `Database` and `Country`.
- **Problem:** `DecarbServiceImpl.getDropdown` concatenates `type` (and `tabName`) into SQL: `… WHERE type='" + type + "'"`. The endpoint is reachable by any caller with the browser, not only this page.
- **Impact:** any authenticated (or, given the cross-cutting auth state, possibly any) client can inject SQL. Same class as `EDIT_ENTER_DATA_ANALYSIS.md` B.1 / `TARGET_SETTING_ANALYSIS.md` B.1.
- **React:** sends `type` via axios `params`; this prevents nothing server-side. Documented only (contract preserved).
- **Backend (future) — GS-BE-4:** bind parameters. *Test:* `type=x' OR '1'='1` must return an empty list / 400.

### B.2 A failed save is reported as "Data saved successfully" — *Correctness / data integrity, High*
- **Angular:** `if (response) { toast success; … }` — never reads `response.status`.
- **Problem:** the backend answers HTTP 200 with a body `status` 400 on failure (`saveOrg`'s `catch`), and (worse) `updateData` swallows its own exceptions, so an UPDATE that errors still returns `200 "success"` (GS-BE-1). The UI then re-GETs and quietly shows the *old* values.
- **Impact:** the user believes a change to the emission-factor database / GWP / baseline year was stored when it was not.
- **React (implemented, deviation D-1):** treats only body `status === 200` as success; otherwise shows an error toast and keeps the user's edits. This cannot fix the swallowed-exception case — that needs GS-BE-1.
- **Backend (future) — GS-BE-1:** let `updateData` throw (or return the affected row count) and map failures to a non-200 / `400` with a message.

### B.3 No recalculation after a configuration change; the "recalculate?" prompt is partial and brittle — *Correctness / UX, High*
- **Angular:**
  1. The prompt appears only when the **Equity Share** changed *from a non-empty value* (`oldShare && form.share !== oldShare`). Changing the **Emission Factor Database, GWP version, Baseline Year, Organizational Boundary, Country** — all of which change calculated results — never prompts.
  2. It appears on **leaving the page** (`ngOnDestroy`) and cannot be postponed; the only way to dismiss it is "no", after which the flag is cleared and the question is never asked again for that change.
  3. "Yes" calls `GET general/completeSetup?date=` + `selectedDate`, where `selectedDate` is only set by the date dialogs (`ConfirmationDialogComponent` / the landing page's recalculation flow). If the user never opened one, the request is sent as `date=undefined`.
- **Problem / impact:** stored `calculation_history` (and therefore every dashboard, report and target) can silently disagree with the saved configuration; users get no warning for most of the settings on this page.
- **React (ported with the Scope 1 tab — GS-1 closed):** the shared prompt (`recalcSlice` + `<RecalculatePrompt />`) is used here too: after a save that **changes an existing, non-empty Equity Share** the page flags "changes detected" (Angular's exact condition), and leaving the page asks "Configuration changes have been detected. Would you like to recalculate?" with a date picker (default 1 January of the organisation's baseline year). The date is always sent (Angular sends `date=undefined` if its dialog was never opened). The other settings never prompt (parity) — see GS-FE-8.
- **Backend (future) — GS-BE-5:** either recalculate (asynchronously, with progress) when the organisation row changes in a calculation-relevant field, or return a `needsRecalculation` flag in the save response so every client can prompt consistently.

### B.4 Confirm stays disabled after changing only the address — *Frontend bug, Medium*
- **Angular:** Confirm is `[disabled]="pristine || invalid"`. The address modal updates the `address` control with `patchValue` (programmatic → does not mark the form dirty) and the modal's fields live in a *separate* `addressForm`. So a user who edits **only** the address cannot save it; it is saved only if some other field is also changed.
- **Impact:** a plain address correction appears to "not work".
- **React:** reproduced on purpose (parity rule); see `SetupForm.jsx` `onSave` comment. **Proposed fix — GS-FE-1:** mark the form dirty when the address dialog commits (`shouldDirty: true`) — a one-line change; awaiting approval.

### B.5 Address modal: Cancel keeps the edits; two address components — *Frontend bug / tech debt, Medium*
- **Angular:** `cancelAddress()` only hides the modal. The typed text stays in `addressForm`, and the next Confirm sends `JSON.stringify(addressForm.value)` — i.e. a "cancelled" address edit is saved with the next unrelated change. The reusable `AddressDialogComponent` (line 2 optional) is never opened; the inline modal (line 2 **required**) is used.
- **React (implemented, deviation D-2):** the dialog edits a private copy; Cancel discards, OK commits. Line 2 stays required (as in the live modal).
- **Later — GS-FE-2:** decide whether Address Line 2 should really be required (it is optional in the unused component and is often empty in real addresses).

### B.6 Dial-code handling is inconsistent — *Frontend bug / tech debt, Low–Medium*
- **Angular:** on load, the dial code comes from the **address's country text**, not the registered Country dropdown (so a Country of "India" with an address country of "IN" shows no code); on change it comes from the dropdown. The 238-row table is hard-coded in the component, contains duplicates and non-countries ("Oceania", "World", "Africa", "Europe"), and matches by exact English name, so any renamed/missing `dropdown_field` country gets no code.
- The code is editable, not validated, and is sent to the backend, which ignores it (`Organisation` has no such field) — so the dial code is **never stored**; the phone number is stored without it.
- **React:** same behaviour; table copied verbatim to `src/constants/countryDialCodes.js` (first-match lookup, as `Array.find`).
- **Later — GS-FE-3 / GS-BE-6:** store the dial code (or a full international number) and take the table from the backend.

### B.7 No format validation (email, phone, equity share, name lengths) — *Validation, Medium*
- **Angular:** every field is only "required" — and "required" accepts whitespace. `email` is not checked for format; `phone` is a number input (leading zeros and "+" are lost); **Equity Share is free text** (can be "abc", "40.5" or 250) yet is later parsed as an integer for equity-based emission allocation (see Backend below).
- **Backend:** none either (`@RequestBody Organisation`, no `@Valid`). The equity share is consumed by `DecarbUtil.getShareValue`: `Integer.parseInt(org.getShare()) / 100` inside a `try { … } catch (Exception e) {}` that **falls back to a share of 1.0 (100 %)**.
- **Impact:** an Equity Share entered as `40.5`, `40%` or ` 40` is accepted by the UI and the API, then silently treated as **100 %** in the emission allocation — the organisation's reported emissions are overstated with no error anywhere. Values above 100 or below 0 are accepted too. Garbage can also reach the Annual Report header (email/phone).
- **React:** identical rules (parity). **Later — GS-FE-4 / GS-BE-2:** email format, phone as text with a pattern, Equity Share integer `1 ≤ x ≤ 100`, trimmed required checks, max lengths — on both sides.

### B.8 Baseline Year list is fixed to 2015–2024 — *Functional limit, Medium*
- **Angular:** `Array.from({length: 10}, (_, i) => String(2015 + i))`.
- **Impact:** in 2026, 2025/2026 cannot be chosen; if the stored value is outside the list (or a number rather than a string) the dropdown shows blank and the form is invalid until another value is picked. The tooltip says "cannot be earlier than 2015" but nothing prevents a baseline after the data available.
- **React:** same fixed list (parity). **Later — GS-FE-5:** `2015 … current year`.

### B.9 Equity Share tooltip text is wrong — *Content, Low*
- **Angular:** the tooltip repeats the organisation-details sentence ("The Organization name, address, contact person … will be used for updating the annual GHG report") instead of explaining the equity share. **React:** verbatim. **Later — GS-FE-6:** write the correct help text (needs product input).

### B.10 No server-side authorisation; any role can overwrite the organisation — *Security, High*
- **Problem:** `POST general/organisation` has no role check (`USER` is only blocked by the UI redirect). Cross-cutting (`docs/backend-context.md`).
- **React:** `USER` is redirected exactly as Angular does; nothing more is possible client-side. **Backend — GS-BE-7:** restrict to `SUPER_ADMIN`/`ADMIN`.

### B.11 Duplicate organisation rows are possible — *Data integrity, Medium*
- **Problem:** the backend **inserts** when `id` is absent, `getOrg` is `LIMIT 1` without `ORDER BY`, and there is no uniqueness constraint. If the page's GET fails or returns `null` while a row exists (e.g. a transient error in Angular — the error callback does nothing and the form stays empty), Confirm inserts a **second** organisation, and which one is read afterwards is undefined.
- **React (implemented, deviation D-3):** if any of the three loads fails the form is not shown (error + Retry), so a save can never go out without a successfully loaded organisation. A genuinely empty database (`data: null`) still allows the first-time insert, as Angular.
- **Backend (future) — GS-BE-3:** single-row constraint / upsert on a fixed id; deterministic `ORDER BY id`.

### B.12 Malformed stored address breaks the page — *Robustness, Low*
- **Angular:** `JSON.parse(response.address)` throws on `null`/non-JSON, so the form never fills. **React (deviation D-4):** parsed defensively; a bad value becomes an empty address (the user must re-enter it).

### B.13 Minor / maintainability — *Low*
- `console.log('country code not foud ', …)`, a pasted `curl` comment, a 238-row table inside the component, `Number()` casts done by mutating the live form (`patchValue` in `submitForm` flips the dropdowns' bound values to numbers before the re-GET), a redundant filter: the `type=Database` response is also filtered for `Country` rows, which the backend never includes (it filters by `type` in SQL), so that branch is dead.
- `GET general/organisation` is also fetched by the Annual Report and Target Setting pages; Angular has no cache invalidation between them (each page re-fetches on entry). React: a save invalidates their query keys (GS-2).

---

## C. Backend backlog (work list for the backend team)

| ID | Priority | Item | Why / acceptance test |
|---|---|---|---|
| **GS-BE-1** | High | `updateData` must not swallow exceptions; `saveOrg` must report failure | A failing UPDATE returns non-200 / body `400` with a message; unit test with a forced constraint violation |
| **GS-BE-2** | High | Validate the `Organisation` request (`@Valid`): required fields, email format, `share` an integer 1–100 (or change `getShareValue` to parse decimals **and fail loudly** instead of silently using 100 %), lengths, `baselineYear` range, `county`/`dbType` exist in `dropdown_field` | UI is not the only client; bad payload → HTTP 400 with field messages |
| **GS-BE-3** | Medium | One organisation row: unique constraint / upsert; deterministic `getOrg` (`ORDER BY id`) | Two POSTs without `id` do not create two rows |
| **GS-BE-4** | High | Bind parameters in `getDropdown` (and every concatenated query in `DecarbServiceImpl`) | `type=x' OR '1'='1` returns nothing |
| **GS-BE-5** | High | Recalculate (async + progress) or return `needsRecalculation` when a calculation-relevant organisation field changes | Changing `gwp`/`dbType`/`baselineYear`/`boundy`/`share`/`county` is detectable by every client |
| **GS-BE-6** | Low | Persist the phone dial code (or a full E.164 number); expose country dial codes from `dropdown_field` | Dial code round-trips; the hard-coded table can be deleted |
| **GS-BE-7** | High | Role check on `POST general/organisation` (and `/update`) | `USER` token gets 403 |
| **GS-BE-8** | Low | `updateData` ignores `null` fields — provide a way to clear a field; decide the fate of the unused `POST general/organisation/update` | Clearing e.g. `share` is possible and explicit |

## D. Frontend work list (not implemented — needs approval)

| ID | Item | Related |
|---|---|---|
| **GS-FE-1** | Address-only change should enable Confirm (`shouldDirty: true` in `SetupForm` `onSave`) | B.4 |
| **GS-FE-2** | Decide if Address Line 2 is really required | B.5 |
| **GS-FE-3** | Dial code: persist / validate / source from backend | B.6 |
| **GS-FE-4** | Email format, phone pattern, Equity Share as an integer 1–100 (what the backend can actually parse), trim | B.7 |
| **GS-FE-5** | Baseline Year list `2015 … current year` | B.8 |
| **GS-FE-6** | Correct Equity Share help text | B.9 |
| **GS-FE-7** | "Unsaved changes" guard when leaving the page with a dirty form (Angular has none) | — |
| **GS-FE-8** | Also prompt for recalculation after changes to Database / GWP / Baseline Year / Boundary / Country (needs product sign-off) | B.3 |

## E. Decisions

| # | Decision | Status |
|---|---|---|
| E.1 | Recalculate-on-leave prompt (B.3 / GS-1): ported with the Scope 1 tab and shared. Still only triggered by an Equity Share change on this page (Angular's rule); whether Database / GWP / Baseline Year / Boundary / Country changes should prompt too is a product decision (GS-FE-8 / GS-BE-5). | **Ported; scope of triggers open** |
| E.2 | Route name `GHG_setup` (mixed case, as instructed) with `setup` as the default tab; React-Router matching is case-insensitive so `/ghg_setup/setup` also works, but only `/GHG_setup/...` is ever generated. | Taken |
| E.3 | Tabs that are not built are shown dimmed/inert in the sidebar instead of linking to the 404 page. | Taken |
| E.4 | Parity first (`CLAUDE.md`): Angular's quirks B.4, B.6, B.7, B.8, B.9 are reproduced and listed above, not fixed. | Taken |

## F. React: what is implemented

### F.1 Files

| File | Purpose |
|---|---|
| `src/pages/ghgSetup/setup/SetupPage.jsx` | Route component: role redirect (`USER` → landing), loading / error+Retry / form states, page header ("Setup", subtitle "GHG Inventory Setup") |
| `src/pages/ghgSetup/setup/components/SetupForm.jsx` | The form (react-hook-form + zod, MUI `TextField` + the shared `Dropdown`), help tooltips, conditional Equity Share, dial-code autofill, Confirm |
| `src/pages/ghgSetup/setup/components/AddressDialog.jsx` | Address pop-up (MUI `Dialog`, own form state) |
| `src/pages/ghgSetup/setup/setupForm.js` | Option lists, zod schemas, `orgToFormState` (load mapping), `buildPayload` (save mapping), defensive `parseAddress` |
| `src/pages/ghgSetup/setup/hooks/useSetupData.js` | Queries (2 dropdowns, organisation with `gcTime: 0`, no focus-refetch) + save mutation (invalidates `ghgSetup.organisation` and `report.organisation`) |
| `src/services/ghgSetupService.js` | `getOrganisation`, `getDropdown`, `saveOrganisation` (checks body `status`) |
| `src/constants/countryDialCodes.js` | Angular's dial-code table, copied programmatically (238 rows, same order) |
| `src/layouts/DashboardLayout/GhgSetupNav.jsx`, `shellNav.js` (`GHG_SETUP_NAV`), `Sidebar.jsx` | Sidebar for the group |
| `src/constants/routes.js`, `src/routes/index.jsx`, `src/constants/queryKeys.js`, `src/pages/landing/LandingPage.jsx` | Routes, query keys, landing tile target |
| `src/components/common/InfoTip/InfoTip.jsx` | New shared component: "i" badge + titled tooltip card with arrow (from the design handoff); theme tokens only; accepts a string or a bullet list |
| `src/components/common/FieldTrigger/FieldTrigger.jsx` | The label is now optional (the Setup form draws its own label column); existing callers unchanged |

### F.2 Behaviour reproduced from Angular

Field set, required rules, Confirm enabled only when dirty and valid, Equity Share shown/required only for Equity (and cleared when leaving it), dial-code autofill on country change, dial code on load from the address country, address shown as first 30 characters of line 1 and read-only, address dialog with five required parts, POST body shape (`dbType`/`county` numeric, `address` JSON string, `id` only when known, UI-only `code` included), re-fetch after a save, `USER` redirect, tooltip texts, "Field is required." messages, baseline-year list, GWP options.

### F.3 Deviations from Angular (complete list)

| # | Deviation | Why |
|---|---|---|
| **D-1** | Success toast only when the body `status` is 200; otherwise an error toast | B.2 — avoids reporting a failed save as saved |
| **D-2** | Address dialog **Cancel discards** the edits | B.5 — Angular saves "cancelled" edits later |
| **D-3** | Form is withheld (error + Retry) if the organisation/dropdowns fail to load | B.11 — would otherwise insert a duplicate row |
| **D-4** | Malformed stored address → empty address instead of a crash | B.12 |
| **D-5** | Loading spinner until all three loads finish (Angular shows an empty form that fills in) | avoids typing into a form that is then overwritten |
| **D-6** | Dirty tracking compares with the loaded values (typing a change and reverting it makes the form pristine again; Angular stays dirty) | react-hook-form semantics; harmless |
| **D-7** | Save button shows "Saving…" and is disabled while the request is in flight | prevents a double POST (which, with no `id` on first setup, would insert twice) |
| **D-9** | Layout, header and copy follow the approved design handoff (`design_handoff_ghg_setup`): page title "GHG Setup" / subtitle "Organisation details and GHG accounting settings", two cards (Organisation details · GHG accounting settings), label column + control column rows, footer with right-aligned Confirm and a "Settings saved" note that clears on the next edit. Colours/fonts come from `src/theme` tokens (no new hex values); components are the existing `Dropdown`, themed MUI `TextField`/`Button`. The handoff's mock data was NOT used: field values, option labels (`Operational`/`Financial`, not "… Control"), the baseline-year list (2015–2024) and the tooltip texts stay Angular's, as they are backend/contract values | design handoff |
| **D-8** | Address button uses a map-pin icon (Angular's `assets/address.png` is not in the React assets) | cosmetic |

### F.4 Not ported

Nothing from Angular's page is left out. (The recalculate-on-leave prompt, initially deferred, was added with the Scope 1 tab.)

## G. Status & verification

| Item | State |
|---|---|
| Route `/GHG_setup` → `/GHG_setup/setup`, landing tile, sidebar group | Done |
| Setup form (all fields, validation, address dialog, save) | Done |
| `npm run build` | Passes |
| ESLint / Prettier on the new and changed files | Clean (pre-existing CRLF files elsewhere in `src/` still report prettier errors; untouched) |
| Load mapping / payload / validation rules checked with a Node script (existing org → form values and back to the exact POST body; Equity-share rule; malformed address; no `id` for a first-time save) | Verified |
| **Browser test against a live backend** (load an organisation, edit, save, reload; empty database; `USER` role redirect; save failure toast) | **Not done yet — must be done before release** |
| Side-by-side comparison with the Angular page on real data | Not done |

Suggested manual checks: (1) open `/GHG_setup` → lands on `/GHG_setup/setup`, "Setup" is highlighted, other tabs are dimmed; (2) existing organisation fills every field incl. country, database, GWP, address line 1 (30 chars) and the dial code; (3) change the Country → dial code updates; (4) choose Equity → Equity Share appears and is required, choose Financial → it disappears; (5) open the address dialog, clear a field → "Field is required.", Cancel → nothing changed; (6) change a field, Confirm → success toast, the form reloads with the saved values, Annual Report shows the new details; (7) `USER` login → `/GHG_setup/setup` redirects to the landing page; (8) stop the backend → error + Retry, no form.
