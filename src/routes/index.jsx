import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicRoute } from './PublicRoute';
import { AuthLayout } from '@/layouts/AuthLayout/AuthLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout/DashboardLayout';
import { Loader } from '@/components/common/Loader/Loader';
import { ROUTES } from '@/constants/routes';

/**
 * Route-level code splitting via React.lazy.
 *
 * WHY lazy at the route level?
 * Each page bundle is only downloaded when the user navigates to that route.
 * This keeps the initial JS payload small and makes first meaningful paint faster.
 * Vite automatically creates separate chunks for each lazy() import.
 */

// eslint-disable-next-line react-refresh/only-export-components
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
// eslint-disable-next-line react-refresh/only-export-components
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'));
// eslint-disable-next-line react-refresh/only-export-components
const EmissionDashboardPage = lazy(
  () => import('@/pages/dashboard/emission/EmissionDashboardPage')
);
// eslint-disable-next-line react-refresh/only-export-components
const EditEnterDataPage = lazy(() => import('@/pages/dashboard/edit/EditEnterDataPage'));
// eslint-disable-next-line react-refresh/only-export-components
const TargetSettingPage = lazy(() => import('@/pages/dashboard/target/TargetSettingPage'));
// eslint-disable-next-line react-refresh/only-export-components
const EquipmentBenchmarkingPage = lazy(
  () => import('@/pages/dashboard/benchmarking/EquipmentBenchmarkingPage')
);
// eslint-disable-next-line react-refresh/only-export-components
const GhgSetupPage = lazy(() => import('@/pages/ghgSetup/setup/SetupPage'));
// eslint-disable-next-line react-refresh/only-export-components
const ScopeOnePage = lazy(() => import('@/pages/ghgSetup/scopeOne/ScopeOnePage'));
// eslint-disable-next-line react-refresh/only-export-components
const ScopeTwoPage = lazy(() => import('@/pages/ghgSetup/scopeTwo/ScopeTwoPage'));
// eslint-disable-next-line react-refresh/only-export-components
const CustomizePage = lazy(() => import('@/pages/ghgSetup/customize/CustomizePage'));
// eslint-disable-next-line react-refresh/only-export-components
const EquipmentEmissionPage = lazy(
  () => import('@/pages/dashboard/emission/EquipmentEmissionPage')
);
// eslint-disable-next-line react-refresh/only-export-components
const AnnualReportPage = lazy(() => import('@/pages/report/AnnualReportPage'));
// eslint-disable-next-line react-refresh/only-export-components
const MonthlySummaryPage = lazy(() => import('@/pages/report/MonthlySummaryPage'));
// eslint-disable-next-line react-refresh/only-export-components
const LandingPage = lazy(() => import('@/pages/landing/LandingPage'));
// eslint-disable-next-line react-refresh/only-export-components
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
// eslint-disable-next-line react-refresh/only-export-components
const ErrorPage = lazy(() => import('@/pages/ErrorPage'));

const wrap = (Component) => (
  <Suspense fallback={<Loader />}>
    <Component />
  </Suspense>
);

const router = createBrowserRouter([
  // "/" is the app home: it goes to the landing page (Angular's /landing-page), which is protected —
  // an unauthenticated visitor is sent on to /login by ProtectedRoute.
  { path: ROUTES.HOME, element: <Navigate to={ROUTES.LANDING} replace /> },

  // ── Public routes (redirect out if already authenticated) ──
  {
    element: <PublicRoute />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: ROUTES.LOGIN, element: wrap(LoginPage) },
          { path: ROUTES.FORGOT_PASSWORD, element: wrap(ForgotPasswordPage) },
        ],
      },
    ],
  },

  // ── Protected routes (redirect to /login if not authenticated) ──
  {
    element: <ProtectedRoute />,
    children: [
      // Landing page: full-screen, outside the dashboard shell (like Angular).
      { path: ROUTES.LANDING, element: wrap(LandingPage) },
      {
        element: <DashboardLayout />,
        children: [
          // /dashboard itself has no page — it lands on the emission dashboard (also the
          // post-login redirect target). Angular's /dashboard is GHG Setup, which lives under
          // /GHG_setup in React; see docs/EMISSION_DASHBOARD_ANALYSIS.md Q1 and docs/GHG_setup/.
          {
            path: ROUTES.DASHBOARD,
            element: <Navigate to={ROUTES.DASHBOARD_EMISSION} replace />,
          },
          { path: ROUTES.DASHBOARD_EMISSION, element: wrap(EmissionDashboardPage) },
          { path: ROUTES.DASHBOARD_EMISSION_EQUIPMENT, element: wrap(EquipmentEmissionPage) },
          { path: ROUTES.DASHBOARD_TARGET_SETTING, element: wrap(TargetSettingPage) },
          { path: ROUTES.DASHBOARD_EDIT_ENTER_DATA, element: wrap(EditEnterDataPage) },
          {
            path: ROUTES.DASHBOARD_EQUIPMENT_BENCHMARKING,
            element: wrap(EquipmentBenchmarkingPage),
          },
          // GHG Setup group: /GHG_setup lands on its default tab, Setup. The other tabs of the group
          // (org-setup, master-data, scope 1/2, customize) are added here as they are ported.
          { path: ROUTES.GHG_SETUP, element: <Navigate to={ROUTES.GHG_SETUP_SETUP} replace /> },
          { path: ROUTES.GHG_SETUP_SETUP, element: wrap(GhgSetupPage) },
          { path: ROUTES.GHG_SETUP_SCOPE_ONE, element: wrap(ScopeOnePage) },
          { path: ROUTES.GHG_SETUP_SCOPE_TWO, element: wrap(ScopeTwoPage) },
          { path: ROUTES.GHG_SETUP_CUSTOMIZE, element: wrap(CustomizePage) },
          { path: ROUTES.REPORT_REPORT, element: wrap(AnnualReportPage) },
          { path: ROUTES.REPORT_MONTHLY_SUMMARY, element: wrap(MonthlySummaryPage) },
          // Add more protected routes here as features grow
        ],
      },
    ],
  },

  // ── Utility routes ────────────────────────────────────────
  { path: ROUTES.ERROR, element: wrap(ErrorPage) },
  { path: ROUTES.NOT_FOUND, element: wrap(NotFoundPage) },
  { path: '*', element: wrap(NotFoundPage) },
]);

export { router };
