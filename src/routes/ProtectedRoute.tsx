import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { FullScreenLoader } from '@/components/common/FullScreenLoader';
import { ROUTES } from '@/constants/routes';

/** Gates the app behind auth: shows a loader while resolving, else redirects to login. */
export function ProtectedRoute() {
  const { status, isAuthenticated } = useAuth();

  if (status === 'loading') return <FullScreenLoader />;
  if (!isAuthenticated) return <Navigate to={ROUTES.login} replace />;
  return <Outlet />;
}
