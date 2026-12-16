const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'

export async function fetchScenarios() {
  const response = await fetch(API_BASE + '/scenarios')
  if (!response.ok) {
    throw new Error('Failed to fetch saved scenarios (' + response.status + ')')
  }
  return response.json()
}

export async function createScenario(payload) {
  const response = await fetch(API_BASE + '/scenarios', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || 'Failed to save scenario (' + response.status + ')')
  }
  return data
}