
import React, {
  createContext,
  useState,
  useContext,
  useEffect,
} from 'react';

import { useAuth } from './AuthContext';

export const ROLES = {
  MANAGER: 'Warehouse Manager',
  REQUESTER: 'Requesting Entity',
  SUPPLIER: 'Supplier',
  ADMIN: 'Administrator',
  STAFF: 'Warehouse Staff',
};

const RoleContext = createContext(null);

export function RoleProvider({ children }) {
  const { currentUser, initialized } = useAuth();

  const authorizedRoles = currentUser?.roles ?? [];

  const [currentRole, setCurrentRole] = useState(null);

  useEffect(() => {
    if (!initialized) return;

    if (!authorizedRoles.length) {
      setCurrentRole(null);
      return;
    }

    setCurrentRole((previousRole) =>
      authorizedRoles.includes(previousRole)
        ? previousRole
        : authorizedRoles[0]
    );
  }, [initialized, currentUser?.id, authorizedRoles.join('|')]);

  // Users can only switch to roles assigned by Keycloak.
  const selectRole = (role) => {
    if (authorizedRoles.includes(role)) {
      setCurrentRole(role);
    }
  };

  return (
    <RoleContext.Provider
      value={{
        currentRole,
        setCurrentRole: selectRole,
        authorizedRoles,
        ROLES,
      }}
    >
      {children}
    </RoleContext.Provider>
  );
}

export const useRole = () => useContext(RoleContext);
