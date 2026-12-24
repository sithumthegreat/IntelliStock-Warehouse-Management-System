import { canPerformAction } from '../config/roles';
import { useRole } from '../context/RoleContext';

export default function PermissionGate({
  action,
  children,
  fallback = null,
}) {
  const { currentRole } = useRole();

  if (!canPerformAction(currentRole, action)) {
    return fallback;
  }

  return children;
}