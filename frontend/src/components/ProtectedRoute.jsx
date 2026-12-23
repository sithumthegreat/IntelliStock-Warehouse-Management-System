
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute() {
  const { initialized, authenticated, currentUser } = useAuth();

  if (!initialized) {
    return <div className="p-6">Loading IntelliStock...</div>;
  }

  if (!authenticated || !currentUser) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
