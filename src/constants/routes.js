/**
 * Centralized route path constants.
 * Import these instead of hard-coding paths in components and <Link> elements.
 */
export const ROUTES = {
  // Public
  LOGIN: '/login',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',

  // App root — '/' redirects to the landing page (Angular's /landing-page), the home after login.
  HOME: '/',
  LANDING: '/landing-page',
  // Landing tile whose page is not built yet (falls through to the 404 route).
  USER_MANAGEMENT: '/user-management',

  // GHG Setup group. Angular's `/dashboard` (+ `/dashboard/org-setup`, `/dashboard/customize/*`,
  // `/dashboard/emission-scope-*`) is GHG Setup, so React gives it its own prefix — `/dashboard`
  // here is the monitoring group. `/GHG_setup` itself redirects to the default tab, Setup.
  // See docs/GHG_setup/README.md.
  GHG_SETUP: '/GHG_setup',
  GHG_SETUP_SETUP: '/GHG_setup/setup',
  GHG_SETUP_SCOPE_ONE: '/GHG_setup/emission-scope-one', // ?siteId=&siteName=
  GHG_SETUP_SCOPE_TWO: '/GHG_setup/emission-scope-two', // ?siteId=&siteName=
  GHG_SETUP_CUSTOMIZE: '/GHG_setup/customize',

  // Dashboard � Angular parks these under /report/* (they share MonitorModule with the report
  // pages); React groups them under /dashboard. See docs/EMISSION_DASHBOARD_ANALYSIS.md A.1.
  // ROUTES.DASHBOARD itself just redirects to the emission dashboard (also the post-login target).
  DASHBOARD: '/dashboard',
  DASHBOARD_EMISSION: '/dashboard/emission-dashboard',
  DASHBOARD_EMISSION_EQUIPMENT: '/dashboard/emission-dashboard/equipment',
  // Sidebar links only for now � pages not built yet (fall through to the 404 route).
  DASHBOARD_TARGET_SETTING: '/dashboard/target-setting',
  DASHBOARD_EDIT_ENTER_DATA: '/dashboard/edit-enter-data',
  // Equipment Benchmarking & Optimization — see docs/EQUIPMENT_BENCHMARKING_ANALYSIS.md.
  DASHBOARD_EQUIPMENT_BENCHMARKING: '/dashboard/equipment-benchmarking',

  // Report
  REPORT_REPORT: '/report/report',
  REPORT_MONTHLY_SUMMARY: '/report/monthly-summary',

  // Profile
  PROFILE: '/profile',
  SETTINGS: '/settings',

  // Error
  NOT_FOUND: '/404',
  ERROR: '/error',
};
