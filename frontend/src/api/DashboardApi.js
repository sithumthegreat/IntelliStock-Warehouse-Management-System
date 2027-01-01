import keycloak, { initializeKeycloak } from '../auth/keycloak';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

async function buildHeaders(extraHeaders = {}, token = null) {
  let authToken = token;

  if (!authToken) {
    try {
      await initializeKeycloak();
    } catch {
      // Ignore if already handled by AuthContext.
    }

    if (keycloak.authenticated) {
      try {
        await keycloak.updateToken(30);
      } catch {
        // Fall back to existing token if refresh fails.
      }
    }

    authToken = keycloak.token;
  }

  return {
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    ...extraHeaders,
  };
}

async function getJson(path, token = null) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: await buildHeaders({}, token),
  });
  if (!res.ok) {
    throw new Error(`Request failed for ${path} (${res.status})`);
  }
  return res.json();
}

export function fetchAnalyticsOverview(token = null) {
  return getJson('/analytics/overview', token);
}

export function fetchStockRequests(token = null) {
  return getJson('/inventory/requests', token);
}

export function fetchPurchaseOrders(token = null) {
  return getJson('/purchase-orders', token);
}

export function fetchProducts(token = null) {
  return getJson('/inventory/products', token);
}