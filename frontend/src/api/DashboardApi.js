const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

async function getJson(path) {
  const res = await fetch(`${BASE_URL}${path}`);
  if (!res.ok) {
    throw new Error(`Request failed for ${path} (${res.status})`);
  }
  return res.json();
}

export function fetchAnalyticsOverview() {
  return getJson('/analytics/overview');
}

export function fetchStockRequests() {
  return getJson('/inventory/requests');
}

export function fetchPurchaseOrders() {
  return getJson('/purchase-orders');
}

export function fetchProducts() {
  return getJson('/scenarios/products');
}