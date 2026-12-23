const API_BASE =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'

async function scheduleRequest(path, getAccessToken, options = {}) {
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
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    })
  } catch {
    throw new Error('Could not connect to the forecasting server.')
  }

  if (!response.ok) {
    const message = await response.text()
    throw new Error(
      message || `Schedule request failed (${response.status}).`
    )
  }

  if (response.status === 204) return null

  const text = await response.text()
  return text ? JSON.parse(text) : null
}

export function fetchForecastSchedules(getAccessToken) {
  return scheduleRequest('/forecasting/schedules', getAccessToken)
}

export function createForecastSchedule(schedule, getAccessToken) {
  return scheduleRequest('/forecasting/schedules', getAccessToken, {
    method: 'POST',
    body: JSON.stringify(schedule),
  })
}

export function updateForecastSchedule(id, schedule, getAccessToken) {
  return scheduleRequest(
    `/forecasting/schedules/${encodeURIComponent(id)}`,
    getAccessToken,
    {
      method: 'PUT',
      body: JSON.stringify(schedule),
    }
  )
}

export function updateForecastScheduleStatus(id, active, getAccessToken) {
  return scheduleRequest(
    `/forecasting/schedules/${encodeURIComponent(id)}/status`,
    getAccessToken,
    {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    }
  )
}