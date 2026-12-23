
import Keycloak from 'keycloak-js';

const keycloak = new Keycloak({
  url: 'http://localhost:8180',
  realm: 'intellistock',
  clientId: 'intellistock-frontend',
});

// Ensure Keycloak is initialized only once,
// even when React Strict Mode runs effects twice.
let initializationPromise = null;

export const initializeKeycloak = () => {
  if (!initializationPromise) {
    initializationPromise = keycloak
      .init({
        onLoad: 'check-sso',
        pkceMethod: 'S256',
        checkLoginIframe: false,
      })
      .catch((error) => {
        initializationPromise = null;
        throw error;
      });
  }

  return initializationPromise;
};

export default keycloak;
