import { Navigate, Outlet, useLocation } from 'react-router';
import { FullPageLoading } from '@/components/ui/States';
import { ROUTES } from '@/constants/app';
import { useAuth } from '@/hooks/useAuth';
import { withNext } from '@/utils/redirect';

/**
 * UX-only guard: redirects signed-out visitors to the login page.
 * Data is protected by RLS in the database, not by this component.
 */
export function RequireAuth() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <FullPageLoading />;
  if (!user) return <Navigate to={withNext(ROUTES.login, location.pathname + location.search)} replace />;
  return <Outlet />;
}
