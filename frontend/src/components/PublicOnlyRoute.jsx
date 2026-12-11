import { Navigate, Outlet } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import LoadingSpinner from './LoadingSpinner';

function PublicOnlyRoute() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingSpinner label="Checking your session" />;
  return user ? <Navigate replace to="/events" /> : <Outlet />;
}

export default PublicOnlyRoute;
