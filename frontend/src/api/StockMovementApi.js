const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'

export async function fetchInventoryProducts() {
  const response = await fetch(`${API_BASE}/inventory/products`)
  if (!response.ok) {
    throw new Error(`Failed to fetch inventory products (${response.status})`)
  }
  return response.json()
}

export async function fetchStockMovements() {
  const response = await fetch(`${API_BASE}/inventory/movements`)
  if (!response.ok) {
    throw new Error(`Failed to fetch stock movement history (${response.status})`)
  }
  return response.json()
}

export async function createManualStockMovement(payload) {
  const response = await fetch(`${API_BASE}/inventory/movements/manual`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || `Failed to record stock movement (${response.status})`)
  }
  return data
}