import keycloak, { initializeKeycloak } from '../auth/keycloak'
import { ROLES } from '../context/RoleContext'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'

function normalizeRoleHeader(activeRole) {
  switch (activeRole) {
    case ROLES.REQUESTER:
      return 'REQUESTING_ENTITY'
    case ROLES.MANAGER:
    case ROLES.ADMIN:
      return 'WAREHOUSE_MANAGER'
    case ROLES.STAFF:
      return 'WAREHOUSE_STAFF'
    case ROLES.SUPPLIER:
      return 'SUPPLIER'
    default:
      return 'WAREHOUSE_MANAGER'
  }
}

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

async function requestJson(url, options = {}, activeRole = null, userEmail = null) {
  const headers = await buildAuthHeaders({
    'Content-Type': 'application/json',
    ...(activeRole ? { 'X-Simulated-Role': normalizeRoleHeader(activeRole) } : {}),
    ...(userEmail ? { 'X-Simulated-User-Email': userEmail } : {}),
    ...options.headers,
  })

  const res = await fetch(url, { ...options, headers })
  if (res.status === 204) {
    return null
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`)
  }
  return data
}

export function fetchStockRequests() {
  return requestJson(`${API_BASE}/inventory/requests`)
}

export function createStockRequest(payload, activeRole, userEmail) {
  return requestJson(
    `${API_BASE}/inventory/requests`,
    { method: 'POST', body: JSON.stringify(payload) },
    activeRole,
    userEmail
  )
}

export function approveStockRequest(requestId, payload, activeRole, userEmail) {
  return requestJson(
    `${API_BASE}/inventory/requests/${requestId}/approve`,
    { method: 'PATCH', body: JSON.stringify(payload || {}) },
    activeRole,
    userEmail
  )
}

export function rejectStockRequest(requestId, managerRemarks, activeRole, userEmail) {
  return requestJson(
    `${API_BASE}/inventory/requests/${requestId}/reject`,
    { method: 'PATCH', body: JSON.stringify({ managerRemarks }) },
    activeRole,
    userEmail
  )
}

export function dispatchStockRequest(requestId, activeRole, userEmail) {
  return requestJson(
    `${API_BASE}/inventory/requests/${requestId}/dispatch`,
    { method: 'PATCH' },
    activeRole,
    userEmail
  )
}

export function confirmStockReceipt(requestId, activeRole) {
  return requestJson(
    `${API_BASE}/inventory/requests/${requestId}/receive`,
    { method: 'PATCH' },
    activeRole
  )
}

export function updateStockRequest(requestId, payload, activeRole) {
  return requestJson(
    `${API_BASE}/inventory/requests/${requestId}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    activeRole
  )
}

export function deleteStockRequest(requestId, activeRole) {
  return requestJson(
    `${API_BASE}/inventory/requests/${requestId}`,
    { method: 'DELETE' },
    activeRole
  )
}