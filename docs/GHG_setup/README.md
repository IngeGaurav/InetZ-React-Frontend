# GHG Setup — route group overview

> Parent document for everything about the **GHG Setup** section of the app. Every per-tab analysis lives in this folder
> (`docs/GHG_setup/`), in the same format as the other route docs (`docs/TARGET_SETTING_ANALYSIS.md` etc.).
> Tabs are ported **one at a time**; this file is the index and the place for decisions that apply to the whole group.

## 1. Route map (Angular → React)

Angular's `#/dashboard` **is GHG Setup** (the name "dashboard" is historical; the monitoring pages live under `#/report/*`).
React keeps `/dashboard/*` for monitoring and gives GHG Setup its own prefix, **`/GHG_setup`**, by instruction.
`/GHG_setup` alone redirects to its default tab, **`/GHG_setup/setup`**.

| Sidebar tab (Angular `dashbaord.json`) | Angular route | React route | Angular component | Status | Document |
|---|---|---|---|---|---|
| Setup *(default)* | `#/dashboard` | **`/GHG_setup/setup`** | `OrganizationFormComponent` (`dashboard/setup/organization-form`) | **Implemented** — exact port | [SETUP_ANALYSIS.md](SETUP_ANALYSIS.md) |
| Organization Setup | `#/dashboard/org-setup` | `/GHG_setup/org-setup` *(planned)* | `OrganisationSetupComponent` (`dashboard/organisation-setup`) | Not started | — |
| Master Data | `#/dashboard/customize/master-data` | `/GHG_setup/master-data` *(planned)* | `MasterDataComponent` (same Angular module as Customize) | Not started | — |
| Scope 1 Emissions | `#/dashboard/emission-scope-one?siteId=` | **`/GHG_setup/emission-scope-one`** (`?siteId=&siteName=`) | `EmissionScopeOneComponent` + 5 tab components | **Implemented** — port, site filter moved to the title row | [SCOPE_ONE_ANALYSIS.md](SCOPE_ONE_ANALYSIS.md) |
| Scope 2 Emissions | `#/dashboard/emission-scope-two?siteId=` | **`/GHG_setup/emission-scope-two`** (`?siteId=&siteName=`) | `EmissionLayoutComponent` (Electricity + Steam) | **Implemented** — port on the shared Scope 1 shell | [SCOPE_TWO_ANALYSIS.md](SCOPE_TWO_ANALYSIS.md) |
| Customize | `#/dashboard/customize` | **`/GHG_setup/customize`** | `CustomizeViewComponent` | **Implemented** — port, action bar pinned (the Angular buttons sit below the fold) | [CUSTOMIZE_ANALYSIS.md](CUSTOMIZE_ANALYSIS.md) |

Planned paths are the proposed names (Angular's last path segment under `/GHG_setup`); confirm them when each tab is picked up.
Angular also nests Scope 1/2 under a per-site sub-menu in `dashbaord.json` (placeholder "Site 1 / Site 2"); that is handled when those tabs are ported.

## 2. What exists in React for the group

| Piece | Where |
|---|---|
| Route constants | `ROUTES.GHG_SETUP`, `ROUTES.GHG_SETUP_SETUP` in `src/constants/routes.js` (the old `ROUTES.SETUP = '/setup'` placeholder was removed) |
| Route registration | `src/routes/index.jsx` — inside the protected `DashboardLayout` block; `/GHG_setup` → `<Navigate>` to `/GHG_setup/setup` |
| Sidebar | `src/layouts/DashboardLayout/GhgSetupNav.jsx`, data in `GHG_SETUP_NAV` (`shellNav.js`). `Sidebar.jsx` picks it for any path under `/GHG_setup` (case-insensitive). Tabs with `built: false` are shown **dimmed and inert** (tooltip "Coming soon") rather than linking to the 404 page — flip `built` when a tab lands |
| Landing tile | "GHG Setup" tile → `ROUTES.GHG_SETUP_SETUP`; tile is hidden for the `USER` role (unchanged) |
| Pages | `src/pages/ghgSetup/<tab>/` (one folder per tab; `components/`, `hooks/` and a `<tab>Form.js` as in `src/pages/dashboard/target/`) |
| Services / query keys | `src/services/ghgSetupService.js`, `queryKeys.ghgSetup.*` |

## 3. Group-wide rules

- **Access.** Angular's `/dashboard` declares `only: ['SUPER_ADMIN','ADMIN']` but `AuthGuard` only checks that a token exists, so the role list is **not
  enforced** (cross-cutting, `docs/backend-context.md`). What *is* enforced is per component: `OrganizationFormComponent` sends the `USER` role back to the
  landing page. React does the same per page (`hasDashboardAccess`). Role gating at the route level is still not implemented anywhere (`ProtectedRoute` has a TODO).
- **Site filter.** Tabs that work on one site (Scope 1, later Scope 2) put a **Site dropdown in the page title row** (Angular used a sidebar sub-menu): sites without write access are greyed out, the first accessible site is the default, and the choice is kept in the URL (`?siteId=&siteName=`). The sidebar entry is a plain link. Implemented once in `src/pages/ghgSetup/EmissionScopePage.jsx` (used by Scope 1 and Scope 2).
- **Tables.** Plain themed `<table>`s in per-site/plant cards (`EmissionTable.jsx`), not DataGrid — see SCOPE_ONE_ANALYSIS.md E.2 for why; Scope 2 reuses them.
- **Breadcrumb / page subtitle.** Every GHG Setup tab uses the title **"GHG Inventory Setup"** in Angular (`breadcrumbTitle`); React shows it as the page subtitle.
- **Parity first.** Same rule as the rest of the migration (`CLAUDE.md`): reproduce Angular, document every problem, fix later after approval. Where a
  deviation was unavoidable or clearly safer it is listed in the tab's "Deviations" section.
- **UI source.** Each tab's layout comes from its design handoff (e.g. `design_handoff_ghg_setup`: `GHGSetup.jsx` + README) — take arrangement, spacing and copy from it, but use the existing theme tokens (`src/theme`, `emissionTheme` `C`) and shared components (`Dropdown`, `InfoTip`, themed MUI inputs/buttons) instead of its hex literals and inline SVGs, and keep Angular's real data/labels instead of its mock data.
- **Document each tab here** as `<TAB>_ANALYSIS.md` using the same A–G structure (Angular behaviour → problems → backend backlog → frontend ideas → decisions →
  implementation → checklist) and add a row to the table above.

## 4. Open items that span several tabs

| ID | Item | Why it is open |
|---|---|---|
| **GS-1** *(done 2026-10-30, with Scope 1)* | **"Configuration changes detected — recalculate?" prompt.** Angular sets a global flag (`EmissionApiService.isChangesDetected`) from Setup, Organization Setup and the Scope 1/2 emission editors, and shows a confirm dialog when the user *leaves* the page; "Yes" calls `GET general/completeSetup?date=…`. | **Ported once, shared:** `recalcSlice` (flag) + `<RecalculatePrompt />` in the layout (message + date picker, default 1 January of the organisation's baseline year → `general/completeSetup`). A page flags changes with `markChangesDetected()` after a save and calls `requestRecalcPrompt()` when it unmounts; Scope 1 (every save/delete, blending) and Setup (Equity Share change) already do. **Every future GHG Setup tab that writes calculation inputs must do the same.** Angular quirks and the destructive nature of `completeSetup`: [SETUP_ANALYSIS.md](SETUP_ANALYSIS.md) B.3, [SCOPE_ONE_ANALYSIS.md](SCOPE_ONE_ANALYSIS.md) B.4. |
| **GS-2** | Organisation row is shared with the Annual Report and Target Setting pages (`general/organisation`). | A save on Setup invalidates their cached copy (`queryKeys.report.organisation`). Any new tab that writes the organisation must do the same. |
