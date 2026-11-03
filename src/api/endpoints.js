/**
 * Centralized API endpoint definitions.
 *
 * Keeps all URLs in one file so a backend route change only requires editing here.
 * Functions accept IDs/slugs and return the full relative path.
 */
export const endpoints = {
  // Real backend contract (Spring Boot `UserController`) — see docs/auth-implementation.md.
  // No refresh endpoint exists; `me` returns only { role, userSiteAccessDetails }, not a full
  // profile (name/email only ever come back from `login`).
  auth: {
    login: '/user/login',
    logout: '/user/logout',
    forgotPassword: '/user/forgot',
    resetPassword: '/user/resetnow',
    me: '/user/dtls',
  },

  users: {
    list: '/users',
    create: '/users',
    detail: (id) => `/users/${id}`,
    update: (id) => `/users/${id}`,
    delete: (id) => `/users/${id}`,
    changePassword: (id) => `/users/${id}/change-password`,
  },

  dashboard: {
    stats: '/dashboard/stats',
    recentActivity: '/dashboard/recent-activity',
  },

  // Real backend contract (Spring Boot `DecarbController`/`EmissionsController`/`OutPutController`)
  // — see D:\InetZ\DECARB_REPORT_ANALYSIS.md for the full trace. All wrapped in the same
  // `{ status, data }` envelope as auth (see docs/auth-implementation.md) — unwrap with
  // `unwrapReportResponse` in reportService.js, don't assume axios's HTTP status alone.
  general: {
    site: '/general/site',
    progress: '/general/progress', // recalculation progress, 0-100 (landing page)
    dropdown: '/general/dropdown', // ?type=&tabName=
    organisation: '/general/organisation',
    orgChart: '/general/orgChart',
    // GHG Setup → Scope 1 (docs/GHG_setup/SCOPE_ONE_ANALYSIS.md A.3)
    masterTags: '/general/masterTags', // historian tag list → [{ id, name }]
    blendingValues: '/general/blendingValues', // GET all / POST one { bioBlending, ethanolBlending, siteId, plantId }
    template: '/general/template', // ?name=Mobile|Pocess|Fugitive → .xlsx (key spelled "Pocess" by the backend)
    runDate: '/general/getRunDate', // NOT the last run: the backend returns 1 Jan of the organisation's baseline year (default for the date pickers)
    countryState: '/general/countryState', // grid / state emission-factor rows [{ country, state, co2… }]
    enthalpy: '/general/calculateEnthalpy', // ?temperature=&pressure= → kcal/kg (steam tag dialog)
    runDetails: '/general/getRunDetails', // status 200 = a calculation run exists, 400 = none yet
    helpPdf: '/general/help-pdf', // the Help Manual (application/pdf)
    changeLog: '/general/changeLog', // audit-log workbook (.xlsx) - SUPER_ADMIN menu item
    completeSetup: '/general/completeSetup', // ?date=YYYY-MM-DD — DELETES history from that date and recalculates
  },

  emissions: {
    site: '/emissions/site',
    plant: (siteId) => `/emissions/plant/${siteId}`,
    // Edit/Enter Data (/dashboard/edit-enter-data) — see docs/EDIT_ENTER_DATA_ANALYSIS.md A.3.
    getEditDetails: '/emissions/getEditDetails', // ?timestamp=YYYY-MM-DD&site=&plant=
    postEditDetails: '/emissions/postEditDetails', // POST: the only write
    // Scope 1 emission rows (docs/GHG_setup/SCOPE_ONE_ANALYSIS.md A.3)
    list: (type, siteId) => `/emissions/${type}/${siteId}`, // type: stationary|mobile|process|fugitive|production
    save: '/emissions', // POST one row; `type` in the body selects the table
    remove: (id, type) => `/emissions/${id}/${type}`, // DELETE
    customFuelList: '/emissions/customFuelList',
    upload: (type, siteId) => `/emissions/upload${type}/${siteId}`, // type: Mobile|Process|Fugitive, multipart
  },

  // Top bar -> Help menu -> Update Database (docs/TOPBAR_ANALYSIS.md A.3)
  database: {
    upload: '/database/upload', // multipart: file + database key; upserts that database's factors
  },

  // GHG Setup -> Customize (docs/GHG_setup/CUSTOMIZE_ANALYSIS.md A.3)
  customise: '/customise', // GET rows of the user's sites / POST all rows (custom factors)

  // Target Setting (/dashboard/target-setting) — see docs/TARGET_SETTING_ANALYSIS.md A.3.
  target: {
    list: '/target', // GET = stored targets, POST = run a calculation (the only write)
    pieChart: '/target/pieChart',
    barChart: '/target/barChart', // ?name=<site name>; empty name = organisation
  },

  output: {
    reportBaseYearScopeValues: '/output/getReportBaseYearScopeValues',
    reportEmissionYearScopeValues: '/output/getReportEmisisoYearScopeValues', // ?year=
    outputEmissions: (siteId) => `/output/organisation/outputEmissions/${siteId}`, // ?year=
    monthlyReport: '/output/monthlyReport',

    // Emission Dashboard (/dashboard/emission-dashboard) � see docs/EMISSION_DASHBOARD_ANALYSIS.md
    // A.5. `base` is 'organisation' | 'site' | 'siteLevel'; `suffix` is '' | '/{siteId}' |
    // '/{siteId}/{plantId}' depending on base. All take ?marketBased=.
    scoped: (base, name, suffix = '') => `/output/${base}/${name}${suffix}`,
    equipmentTable: (siteId) => `/output/equipmentTable/${siteId}`,
    equipmentGraphBar: '/output/equipmentGraphBar',
    siteLevelOverallTable: (siteId) => `/output/siteLevel/overallTable/${siteId}`,
  },
};
