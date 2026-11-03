# InetZ React Frontend

## Before working on auth or any backend-calling code

Read `docs/auth-implementation.md` first — it documents what's actually **built** (login/logout,
route protection, storage, the login response-shape quirk, and an explicit list of what's
deliberately NOT implemented yet: no refresh token, no role gating, no inactivity auto-logout,
no role polling). `docs/backend-context.md` is the underlying research doc it was built from
(reverse-engineered from the Angular app + backend source) — read it for the "why", not the
"what's implemented".

The backend auth will be revamped later; until then, match the *current* Angular/backend contract
exactly rather than a generic access/refresh-token pattern — this is a deliberate interim choice,
not an oversight. Don't extend the auth implementation beyond matching that contract (e.g. don't
add refresh-token handling "for later" — there isn't one today).

For full route-level and controller-level detail beyond the condensed handoff, see `D:\InetZ\ANGULAR_TO_REACT_MIGRATION_ANALYSIS.md` (one directory above this repo).

## Design system

**Material UI (`@mui/material`) is the standard component library.** Tailwind CSS (v4, already scaffolded) is kept but is layout-only — utility classes for `flex`/`grid`/`gap-*`/`p-*`/`m-*`/`w-*`/`h-*`. Never use a Tailwind color/border/shadow/typography utility to restyle an MUI component; use the `sx` prop or extend the theme instead. This keeps one visual system instead of two fighting each other.

**Tables use MUI X DataGrid, Community/free edition** (`@mui/x-data-grid`) — not the plain MUI `<Table>`, not a hand-rolled table.

Theme setup:
- `src/theme/tokens.js` — raw design values (color, font, spacing, radius, shadow). Change brand values here first.
- `src/theme/muiTheme.js` — the actual `createTheme()` call (palette/typography/shape/component overrides), consuming `tokens.js`.
- `src/theme/index.js` — barrel export (`import { theme } from '@/theme'`), wired into `ThemeProvider`+`CssBaseline` in `App.jsx`.
- `src/styles/globals.css` — a bounded subset of shadcn's Tailwind-mapped CSS variables were repointed to match the same brand tokens (so `bg-primary` etc. don't drift from MUI); `.dark` and `--sidebar-*` are untouched.
- Fonts: DM Sans Variable (titles/buttons/KPI values) + Noto Sans Variable (body/labels/tables), self-hosted via `@fontsource-variable/*`, imported in `main.jsx`.

Full component coverage (implemented vs. deferred) is tracked in `docs/design-system.md`. The architecture rationale is logged in `docs/decisions.md` (2026-09-28 entry).

**Existing shadcn/Radix components** (`src/components/ui/*`, `src/components/forms/*`) are legacy/superseded — kept, not deleted, but don't extend them for new work; use MUI instead.

## Angular-to-React Migration Guidelines

* The existing Angular implementation is the source of truth for current functionality and business logic.
* When implementing a page in React, first inspect the corresponding Angular route, components, services, API calls, calculations, and UI behavior.
* Reproduce the existing Angular functionality in React using the existing React design system, Material UI theme, reusable components, and established coding conventions.
* Preserve existing backend API contracts and business logic. Do not introduce a redesign or change functionality unless explicitly requested.
* Document existing bugs, technical debt, performance concerns, security risks, and potential improvements in the relevant analysis Markdown file.
* Do not fix documented issues or perform unrelated refactoring during the initial functional-parity implementation. Address them in later stages after review and approval.
* Maintain an implementation checklist and verify React behavior against the Angular implementation.

First applied to `/report/report` (the "Annual Report" route) — see `D:\InetZ\DECARB_REPORT_ANALYSIS.md` for that route's full analysis, API trace, documented bugs/limitations (not fixed), and implementation-status checklist. One exception worth noting for future routes: this route's report tables use plain MUI `Table` components instead of MUI X DataGrid (see that doc's "Implementation notes" section for why — a fixed parent/child expand-tree with baked-in totals rows doesn't fit DataGrid's row model, and Angular's own implementation is a plain HTML table). The DataGrid rule above still applies by default; deviate only with the same kind of reasoning, not as a default escape hatch.

Second route group analysed: the **Emission Dashboard** (Angular `/report/emission-dashboard` + `/report/emission-dashboard/equipment`; React routes are deliberately renamed to `/dashboard/emission-dashboard` + `/dashboard/emission-dashboard/equipment`, because it is a dashboard page that Angular only parked under `/report`). Investigation and a first implementation (Organisation + Site layouts, Equipment Overview; Plant layout deliberately skipped) are documented in `docs/EMISSION_DASHBOARD_ANALYSIS.md` — **read Section F (decisions + deviations) first.** Not yet verified against live backend data. Notable traps recorded there: Angular's `isLocationBased` flag is inverted (true = Market), Scope 2 chart series are server-side rescaled by a hidden power-of-10 ratio, and the org pie's click-to-site mapping is index-based and can pick the wrong site.

Third route: **Target Setting** (Angular `/report/target-setting` → React `/dashboard/target-setting`) — implemented; see `docs/TARGET_SETTING_ANALYSIS.md` (Angular behaviour, every problem with impact + what the frontend does about it, the **backend backlog BE-1…BE-12**, and the implementation notes). It is the one page in this group that *writes* data (`POST /target`), and the stored targets feed the Emission Dashboard's gauges / Target-vs-Actual chart. Frontend deviations from Angular (stricter validation, confirm-before-overwrite, refetch after calculate) are listed in its Section F. Not yet verified against a live backend.

Fourth route: **Edit/Enter Data** (Angular `/report/edit-enter-data` → React `/dashboard/edit-enter-data`) — **implemented as an exact port of Angular (no behavioural changes, by decision)**; see `docs/EDIT_ENTER_DATA_ANALYSIS.md`. Every suggested frontend change (FE-1…FE-11, Section E.4) and backend change (EE-1…EE-13, Section C) is recorded there as the **later work list**, with detailed findings and code evidence in Section H. The page rewrites `calculation_history` (no audit trail, no authorisation, non-atomic; a multi-site submission is processed against the first row's site) — so none of those problems is mitigated yet. Not verified against a live backend.

Fifth group: **GHG Setup** (Angular `#/dashboard` and its children → React `/GHG_setup/*`; `/GHG_setup` redirects to the default tab `/GHG_setup/setup`). All documents for this group live in **`docs/GHG_setup/`** — start with `docs/GHG_setup/README.md` (route map, per-tab status, group rules, open cross-tab items) and add one `<TAB>_ANALYSIS.md` per tab there. Built so far: **Setup** (`docs/GHG_setup/SETUP_ANALYSIS.md`) **Customize** (`/GHG_setup/customize`, `docs/GHG_setup/CUSTOMIZE_ANALYSIS.md` — default vs custom emission factors, Save, Recalculate; the table scrolls inside a card with the action bar pinned below it so the buttons are always visible), **Scope 2 Emissions** (`/GHG_setup/emission-scope-two`, `docs/GHG_setup/SCOPE_TWO_ANALYSIS.md` — Electricity + Steam on the shared shell `src/pages/ghgSetup/EmissionScopePage.jsx`) and **Scope 1 Emissions** (`/GHG_setup/emission-scope-one`, `docs/GHG_setup/SCOPE_ONE_ANALYSIS.md` — five tabs, site chosen in the page title row with inaccessible sites greyed out; plain themed tables, not DataGrid, reasons in E.2 there). Angular's "recalculate on leave" prompt is a shared piece (`recalcSlice` + `<RecalculatePrompt />` in the layout): a page calls `markChangesDetected()` after saving calculation inputs and `requestRecalcPrompt()` on unmount — do the same in every GHG Setup tab that writes inputs. Other sidebar tabs are shown dimmed until ported (`built` flag in `GHG_SETUP_NAV`). Each tab's layout comes from its design handoff when one exists (see the README "UI source" rule). Not verified against a live backend.

The **top bar** (`src/layouts/DashboardLayout/Header.jsx`): the "?" button opens a Help menu (Help Document viewer for everyone; Change Log Summary + Update Database for SUPER_ADMIN), the former Messages placeholder is now a **Home** button to the landing page — see `docs/TOPBAR_ANALYSIS.md` (note the backend's database upload has no role check and swallows row errors).

The app home is the **landing page** (`/landing-page`, `src/pages/landing/LandingPage.jsx`, port of Angular's `/landing-page`); `/` redirects there and login lands there. Its GHG Setup tile goes to `/GHG_setup/setup`; the User Setup (`/user-management`) tile points at a page that is not built yet. See `docs/decisions.md` (2026-10-19).

## Working across sessions

This project is built up route-by-route across multiple Claude Code sessions. Sessions don't share memory automatically — durable, cross-session context belongs in this file and in `docs/`, not in any one conversation. When you learn something in a session that a future session (on this route or another) would need, write it here or add a doc under `docs/` and link it from this file.
