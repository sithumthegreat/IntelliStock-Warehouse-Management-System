
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import keycloak, { initializeKeycloak } from '../auth/keycloak';

const ROLE_MAP = {
  administrator: 'Administrator',
  warehouse_manager: 'Warehouse Manager',
  warehouse_staff: 'Warehouse Staff',
  requesting_entity: 'Requesting Entity',
  supplier: 'Supplier',
};

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [initialized, setInitialized] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);

  useEffect(() => {
    let mounted = true;

    const clearAuthState = () => {
      if (!mounted) return;

      setAuthenticated(false);
      setCurrentUser(null);
      setAccessToken(null);
    };

    const updateUser = () => {
      if (!mounted) return;

      const token = keycloak.tokenParsed;
      window.getIntelliStockToken = () => keycloak.token;

      if (!token) {
        clearAuthState();
        return;
      }

      const clientRoles =
        token.resource_access?.['intellistock-api']?.roles ?? [];

      const roles = clientRoles
        .map((role) => ROLE_MAP[role])
        .filter(Boolean);

      setCurrentUser({
        id: token.sub,
        name: token.name || token.preferred_username,
        email: token.email,
        username: token.preferred_username,
        roles,
        role: roles[0] ?? null,
        status: 'Active',
      });

      setAccessToken(keycloak.token);
      setAuthenticated(true);
    };

    const handleTokenExpired = async () => {
      try {
        await keycloak.updateToken(30);

        if (mounted && keycloak.authenticated) {
          updateUser();
        }
      } catch (error) {
        console.error('Keycloak token refresh failed:', error);

        clearAuthState();
        keycloak.clearToken();
      }
    };

    // Register callbacks before initialization.
    keycloak.onAuthSuccess = updateUser;
    keycloak.onAuthRefreshSuccess = updateUser;
    keycloak.onAuthLogout = clearAuthState;
    keycloak.onTokenExpired = handleTokenExpired;

    keycloak.onAuthRefreshError = () => {
      console.error('Keycloak authentication refresh failed.');
      clearAuthState();
    };

    const initialize = async () => {
      try {
        const isAuthenticated = await initializeKeycloak();

        if (!mounted) return;

        if (isAuthenticated) {
          updateUser();
        } else {
          clearAuthState();
        }
      } catch (error) {
        console.error('Keycloak initialization failed:', error);

        clearAuthState();
      } finally {
        if (mounted) {
          setInitialized(true);
        }
      }
    };

    initialize();

    return () => {
      mounted = false;

      keycloak.onAuthSuccess = null;
      keycloak.onAuthRefreshSuccess = null;
      keycloak.onAuthLogout = null;
      keycloak.onTokenExpired = null;
      keycloak.onAuthRefreshError = null;
    };
  }, []);

  const login = () => {
    return keycloak.login();
  };

  const logout = () => {
    return keycloak.logout({
      redirectUri: window.location.origin + '/login',
    });
  };

  const getAccessToken = async () => {
    if (!keycloak.authenticated) return null;

    try {
      await keycloak.updateToken(30);
      return keycloak.token;
    } catch (error) {
      console.error('Unable to retrieve a valid access token:', error);

      setAuthenticated(false);
      setCurrentUser(null);
      setAccessToken(null);

      keycloak.clearToken();

      return null;
    }
  };

  // Registration and account verification are managed by Keycloak.
  const register = () => ({
    ok: false,
    code: 'managed-by-keycloak',
  });

  const resend = () => ({
    ok: false,
    code: 'managed-by-keycloak',
  });

  const verifyToken = () => ({
    status: 'managed-by-keycloak',
  });

  const changeEmail = () => ({
    ok: false,
    code: 'managed-by-keycloak',
  });

  const setStatus = () => ({
    ok: false,
    code: 'managed-by-administration-api',
  });

  const findUser = (email) =>
    currentUser?.email?.toLowerCase() === email?.trim().toLowerCase()
      ? currentUser
      : null;

  const value = useMemo(
    () => ({
      initialized,
      authenticated,
      currentUser,
      accessToken,
      users: currentUser ? [currentUser] : [],
      login,
      logout,
      getAccessToken,
      register,
      resend,
      verifyToken,
      changeEmail,
      setStatus,
      findUser,
    }),
    [initialized, authenticated, currentUser, accessToken]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
