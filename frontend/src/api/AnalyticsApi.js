const API_BASE_URL = 'http://localhost:8080/api/analytics'

export async function fetchAnalyticsOverview() {
  const response = await fetch(`${API_BASE_URL}/overview`)
  if (!response.ok) {
    throw new Error(`Failed to load analytics overview (${response.status})`)
  }
  return response.json()
}