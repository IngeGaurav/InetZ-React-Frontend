// Sidebar navigation content for the "single report" view (route /report/report and its
// siblings). Source: Angular app's src/assets/side-menu/report_single.json — the menu the
// Angular side-bar component loads when `_api.isReportPage` is true. Other Angular menu
// variants (dashbaord.json, report.json, user.json) will be wired in as their routes land.
import { AnnualReportIcon, MonthlySummaryIcon } from './shellIcons';
import {
  GridDashboardIcon,
  FlagIcon,
  EditIcon,
  SettingsIcon,
  OrganizationIcon,
  DatabaseIcon,
  PlantFactoryIcon,
  ZapEnergyIcon,
  SlidersIcon,
  GaugeIcon,
} from '@/components/icons';
import { ROUTES } from '@/constants/routes';

export const REPORT_SINGLE_NAV = [
  { label: 'Annual Report', to: ROUTES.REPORT_REPORT, icon: AnnualReportIcon },
  { label: 'Monthly Summary', to: ROUTES.REPORT_MONTHLY_SUMMARY, icon: MonthlySummaryIcon },
];

// Sidebar content for the dashboard group (/dashboard/*). Source: Angular's report.json � the
// menu the Angular side-bar loads for /report/emission-dashboard (docs/EMISSION_DASHBOARD_ANALYSIS.md
// A.2). "Monitor" expands to one entry per site (from `general/site`, replacing the JSON's
// placeholder "Site 1/Site 2") plus a fixed "Equipment" entry. Target Setting / Edit/Enter Data
// are sidebar links only for now � their pages aren't built yet. `hideForRoles`: Angular hides
// Edit/Enter Data for the USER role.
export const DASHBOARD_NAV = [
  {
    key: 'monitor',
    label: 'Monitor',
    to: ROUTES.DASHBOARD_EMISSION,
    icon: GridDashboardIcon,
    expandable: true,
  },
  { key: 'target', label: 'Target Setting', to: ROUTES.DASHBOARD_TARGET_SETTING, icon: FlagIcon },
  {
    key: 'edit',
    label: 'Edit/Enter Data',
    to: ROUTES.DASHBOARD_EDIT_ENTER_DATA,
    icon: EditIcon,
    hideForRoles: ['USER'],
  },
  {
    key: 'equipment-benchmarking',
    label: 'Equipment Benchmarking',
    to: ROUTES.DASHBOARD_EQUIPMENT_BENCHMARKING,
    icon: GaugeIcon,
  },
];

// Sidebar content for the GHG Setup group (/GHG_setup/*). Source: Angular's dashbaord.json (the
// menu the Angular side-bar loads for `data.page === 'dashboard'`). Angular's routes map to
// /GHG_setup/<tab> in React. Every entry's breadcrumbTitle in Angular is "GHG Inventory Setup".
// `built: false` entries are shown dimmed and are not clickable until their page is ported
// (docs/GHG_setup/README.md has the per-tab status); flip them as each tab lands.
export const GHG_SETUP_NAV = [
  { key: 'setup', label: 'Setup', to: ROUTES.GHG_SETUP_SETUP, icon: SettingsIcon, built: true },
  {
    key: 'org-setup',
    label: 'Organization Setup',
    to: `${ROUTES.GHG_SETUP}/org-setup`,
    icon: OrganizationIcon,
    built: false,
  },
  {
    key: 'master-data',
    label: 'Master Data',
    to: `${ROUTES.GHG_SETUP}/master-data`,
    icon: DatabaseIcon,
    built: false,
  },
  {
    key: 'scope-1',
    label: 'Scope 1 Emissions',
    to: ROUTES.GHG_SETUP_SCOPE_ONE,
    icon: PlantFactoryIcon,
    built: true,
  },
  {
    key: 'scope-2',
    label: 'Scope 2 Emissions',
    to: ROUTES.GHG_SETUP_SCOPE_TWO,
    icon: ZapEnergyIcon,
    built: true,
  },
  {
    key: 'customize',
    label: 'Customize',
    to: ROUTES.GHG_SETUP_CUSTOMIZE,
    icon: SlidersIcon,
    built: true,
  },
];
