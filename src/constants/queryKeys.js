/**
 * TanStack Query key factory.
 *
 * WHY a factory pattern?
 * - Prevents typos and magic strings scattered across hooks
 * - Enables fine-grained cache invalidation (invalidate all 'users' keys, or
 *   just the detail for user 42) with a single array prefix check
 * - Keeps all keys co-located so refactoring is safe
 *
 * Usage:
 *   queryClient.invalidateQueries({ queryKey: queryKeys.users.all() })
 *   queryClient.invalidateQueries({ queryKey: queryKeys.users.detail(id) })
 */
export const queryKeys = {
  // Auth
  auth: {
    all: () => ['auth'],
    profile: () => ['auth', 'profile'],
  },

  // Users
  users: {
    all: () => ['users'],
    lists: () => ['users', 'list'],
    list: (filters) => ['users', 'list', filters],
    details: () => ['users', 'detail'],
    detail: (id) => ['users', 'detail', id],
  },

  // Dashboard
  dashboard: {
    all: () => ['dashboard'],
    stats: () => ['dashboard', 'stats'],
    recentActivity: () => ['dashboard', 'recent-activity'],
  },

  // Annual Report route (/report/report) — see D:\InetZ\DECARB_REPORT_ANALYSIS.md
  report: {
    dropdown: (type) => ['report', 'dropdown', type],
    organisation: () => ['report', 'organisation'],
    orgChart: () => ['report', 'org-chart'],
    sites: () => ['report', 'sites'],
    baseYearScopeValues: () => ['report', 'base-year-scope-values'],
    emissionYearScopeValues: (year) => ['report', 'emission-year-scope-values', year],
    outputEmissions: (siteId, year) => ['report', 'output-emissions', siteId, year],
  },

  // Monthly Summary route (/report/monthly-summary) — see docs/MONTHLY_SUMMARY_ANALYSIS.md
  monthlySummary: {
    report: () => ['monthly-summary', 'report'],
  },

  // Emission Dashboard routes (/dashboard/emission-dashboard[/equipment]) � see
  // docs/EMISSION_DASHBOARD_ANALYSIS.md
  emissionDashboard: {
    sites: () => ['emission-dashboard', 'sites'],
    plants: (siteId) => ['emission-dashboard', 'plants', siteId],
    pie: (siteId, marketBased) => ['emission-dashboard', 'pie', siteId ?? 0, marketBased],
    gauge: (n, scope, marketBased) => ['emission-dashboard', 'gauge', n, scope, marketBased],
    monthly: (scope, marketBased) => ['emission-dashboard', 'monthly', scope, marketBased],
    topContributors: (siteId, marketBased) => [
      'emission-dashboard',
      'top-contributors',
      siteId,
      marketBased,
    ],
    targetVsActual: (scope, marketBased) => [
      'emission-dashboard',
      'target-actual',
      scope,
      marketBased,
    ],
    overallTable: (url, marketBased) => ['emission-dashboard', 'overall-table', url, marketBased],
    historical: (scope, marketBased) => ['emission-dashboard', 'historical', scope, marketBased],
    equipmentTable: () => ['emission-dashboard', 'equipment-table'],
    equipmentGraphBar: () => ['emission-dashboard', 'equipment-graph-bar'],
  },

  // Target Setting route (/dashboard/target-setting) — see docs/TARGET_SETTING_ANALYSIS.md
  targetSetting: {
    all: () => ['target-setting'],
    list: () => ['target-setting', 'list'],
    pie: () => ['target-setting', 'pie'],
    bar: (siteName) => ['target-setting', 'bar', siteName ?? ''],
  },

  // Edit/Enter Data route (/dashboard/edit-enter-data) — see docs/EDIT_ENTER_DATA_ANALYSIS.md
  editEnterData: {
    all: () => ['edit-enter-data'],
    rows: (date, site, plant) => ['edit-enter-data', 'rows', date, site, plant],
    plants: (siteId) => ['edit-enter-data', 'plants', siteId],
  },

  // GHG Setup group (/GHG_setup/*) — see docs/GHG_setup/
  ghgSetup: {
    organisation: () => ['ghg-setup', 'organisation'],
    dropdown: (type) => ['ghg-setup', 'dropdown', type],
    // Scope 1 (docs/GHG_setup/SCOPE_ONE_ANALYSIS.md)
    emissions: (type, siteId) => ['ghg-setup', 'emissions', type, siteId],
    emissionsAll: () => ['ghg-setup', 'emissions'],
    tabDropdown: (tab, type) => ['ghg-setup', 'tab-dropdown', tab, type ?? ''],
    masterTags: () => ['ghg-setup', 'master-tags'],
    customFuels: () => ['ghg-setup', 'custom-fuels'],
    blending: () => ['ghg-setup', 'blending'],
    runDate: () => ['ghg-setup', 'run-date'],
    countryStates: () => ['ghg-setup', 'country-states'],
    customise: () => ['ghg-setup', 'customise'],
    runDetails: () => ['ghg-setup', 'run-details'],
    progress: () => ['ghg-setup', 'progress'],
  },

  // Equipment Benchmarking route (/dashboard/equipment-benchmarking) — see
  // docs/EQUIPMENT_BENCHMARKING_ANALYSIS.md
  benchmarking: {
    workbook: () => ['benchmarking', 'workbook'],
  },

  // Generic paginated list helper
  paginatedList: (entity, params) => [entity, 'list', params],
};
