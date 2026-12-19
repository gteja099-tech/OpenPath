import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getRoleHome } from '../utils/roles';
import FullPageLoader from './FullPageLoader';

/**
 * Wraps a private dashboard route.
 *
 * Step 1: wait while a saved token is being verified.
 * Step 2: send guests to the login page.
 * Step 3: if the page belongs to a different role, send the user to their own dashboard.
 */
export default function ProtectedRoute({ allowedRole, children }) {
  const { isAuthenticated, user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) {
    return <FullPageLoader label="Checking your session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  const activeRole = user?.activeRole || user?.role;
  if (allowedRole && activeRole !== allowedRole) {
    return <Navigate to={getRoleHome(activeRole)} replace />;
  }

  return children;
}
