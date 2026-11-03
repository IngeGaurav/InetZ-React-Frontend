import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { Provider as ReduxProvider, useDispatch, useSelector } from 'react-redux';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { theme } from '@/theme';
import { router } from './routes';
import store from './redux/store';
import queryClient from './lib/queryClient';
import { Toaster } from './components/ui/sonner';
import { ErrorBoundary } from './components/common/ErrorBoundary/ErrorBoundary';
import { initTheme } from './redux/slices/themeSlice';
import { logout, selectIsAuthenticated, updateUser } from './redux/slices/authSlice';
import { authService } from './services/authService';

/**
 * Inner app — inside Redux so it can dispatch actions.
 * Handles:
 *   1. Theme initialization on mount (applies dark/light class to <html>)
 *   2. auth:logout events from the Axios 401 interceptor
 *   3. Loading the user's role + per-site access from GET /user/dtls (see below)
 */
const AppInner = () => {
  const dispatch = useDispatch();
  const isAuthenticated = useSelector(selectIsAuthenticated);

  // POST /user/login returns only { userName, token, id, role } - NOT the site-access list (the
  // backend's UserLoginResponse has no such field). Angular gets `userSiteAccessDetails` from
  // GET /user/dtls, which it calls at start-up and every 9 s. Without this, every non-SUPER_ADMIN
  // user looked like they had access to no site. Fetched on login and on each page load;
  // `null` means "no access entries" (the backend sends null for an empty list).
  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }
    let cancelled = false;
    authService
      .getProfile()
      .then((res) => {
        if (!cancelled && res?.status === 200 && res.data) {
          dispatch(
            updateUser({
              role: res.data.role,
              userSiteAccessDetails: res.data.userSiteAccessDetails ?? null,
              accessError: false,
            })
          );
        }
      })
      .catch(() => {
        // Keep what we had; pages that need the list show an error instead of guessing "no access".
        if (!cancelled) {
          dispatch(updateUser({ accessError: true }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, dispatch]);

  useEffect(() => {
    dispatch(initTheme());

    const handleAuthLogout = () => {
      dispatch(logout());
      queryClient.clear();
    };

    window.addEventListener('auth:logout', handleAuthLogout);
    return () => window.removeEventListener('auth:logout', handleAuthLogout);
  }, [dispatch]);

  return (
    <ErrorBoundary>
      <RouterProvider router={router} />
      <Toaster position="top-right" richColors closeButton />
    </ErrorBoundary>
  );
};

const App = () => (
  <ReduxProvider store={store}>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <AppInner />
        {import.meta.env.VITE_ENABLE_REACT_QUERY_DEVTOOLS === 'true' && (
          <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
        )}
      </ThemeProvider>
    </QueryClientProvider>
  </ReduxProvider>
);

export default App;
