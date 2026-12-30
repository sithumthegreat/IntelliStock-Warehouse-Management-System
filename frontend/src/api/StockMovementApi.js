import keycloak, { initializeKeycloak } from '../auth/keycloak'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'

async function buildAuthHeaders(extraHeaders = {}) {
  try {
    await initializeKeycloak()
  } catch {
    // Ignore if already handled by AuthContext.
  }

  if (keycloak.authenticated) {
    try {
      await keycloak.updateToken(30)
    } catch {
      // Fall back to existing token if refresh fails.
    }
  }

  return {
    ...(keycloak.token ? { Authorization: `Bearer ${keycloak.token}` } : {}),
    ...extraHeaders,
  }
}

export async function fetchInventoryProducts() {
  const response = await fetch(`${API_BASE}/inventory/products`, {
    headers: await buildAuthHeaders(),
  })
  if (!response.ok) {
    throw new Error(`Failed to fetch inventory products (${response.status})`)
  }
  return response.json()
}

export async function fetchStockMovements() {
  const response = await fetch(`${API_BASE}/inventory/movements`, {
    headers: await buildAuthHeaders(),
  })
  if (!response.ok) {
    throw new Error(`Failed to fetch stock movement history (${response.status})`)
  }
  return response.json()
}

export async function createManualStockMovement(payload) {
  const response = await fetch(`${API_BASE}/inventory/movements/manual`, {
    method: 'POST',
    headers: await buildAuthHeaders({
      'Content-Type': 'application/json',
    }),
    body: JSON.stringify(payload),
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || `Failed to record stock movement (${response.status})`)
  }
  return data
}