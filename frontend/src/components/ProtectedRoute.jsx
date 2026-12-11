import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import LoadingSpinner from './LoadingSpinner';

function ProtectedRoute({ allowedRoles }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <LoadingSpinner label="Checking your session" />;
  if (!user) return <Navigate replace state={{ from: location }} to="/login" />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate replace to="/events" />;
  return <Outlet />;
}

export default ProtectedRoute;
