const API_BASE =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'

export async function generateForecast(months, getAccessToken) {
  const token = await getAccessToken()

  if (!token) {
    throw new Error('Authentication required. Please log in again.')
  }

  const response = await fetch(
    `${API_BASE}/forecasting/generate?months=${months}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    }
  )

  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || `Forecast generation failed (${response.status})`)
  }

  return response.json()
}