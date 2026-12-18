import { Navigate, Outlet, useSearchParams } from 'react-router';
import { FullPageLoading } from '@/components/ui/States';
import { useAuth } from '@/hooks/useAuth';
import { safeRedirectPath } from '@/utils/redirect';

/** Keeps signed-in users away from the login and register pages. */
export function RedirectIfAuthenticated() {
  const { user, isLoading } = useAuth();
  const [searchParams] = useSearchParams();

  if (isLoading) return <FullPageLoading />;
  if (user) return <Navigate to={safeRedirectPath(searchParams.get('next'))} replace />;
  return <Outlet />;
}
