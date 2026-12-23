import { Outlet, useLocation } from 'react-router-dom';
import { canAccess } from '../config/roles';
import { useAuth } from '../context/AuthContext';
import { useRole } from '../context/RoleContext';
import NoAccess from '../pages/NoAccess';

export default function RoleGuard() {
  const { currentUser } = useAuth();
  const { currentRole, authorizedRoles } = useRole();
  const { pathname } = useLocation();

  if (!currentUser || !currentRole) {
    return <NoAccess />;
  }

  // The selected role must be assigned by Keycloak.
  if (!authorizedRoles.includes(currentRole)) {
    return <NoAccess />;
  }

  // Check whether the selected role can access this page.
  if (!canAccess(currentRole, pathname)) {
    return <NoAccess />;
  }

  return <Outlet />;
}