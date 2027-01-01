
const API_BASE =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'

async function historyRequest(path, getAccessToken) {
  if (typeof getAccessToken !== 'function') {
    throw new Error('Authentication is not available.')
  }

  const token = await getAccessToken()

  if (!token) {
    throw new Error('Your session has expired. Please log in again.')
  }

  let response

  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    })
  } catch {
    throw new Error(
      'Cannot reach the IntelliStock backend. Ensure Spring Boot is running on port 8080.'
    )
  }

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      data?.detail ||
      data?.message ||
      `Failed to retrieve forecast history (${response.status}).`
    )
  }

  return data
}

export function fetchForecastHistory(getAccessToken) {
  return historyRequest('/forecasting/history', getAccessToken)
}

export function fetchForecastRunDetails(runId, getAccessToken) {
  if (!runId) {
    throw new Error('A forecast run ID is required.')
  }

  return historyRequest(
    `/forecasting/history/${encodeURIComponent(runId)}`,
    getAccessToken
  )
}


export function fetchApprovedForecasts(getAccessToken) {
  return historyRequest('/forecasting/history/approved', getAccessToken)
}