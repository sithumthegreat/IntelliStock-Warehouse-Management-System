const API_BASE =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'

async function approvalRequest(path, getAccessToken, options = {}) {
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
    throw new Error('Cannot connect to the IntelliStock backend.')
  }

  const text = await response.text()
  const data = text ? (() => {
    try {
      return JSON.parse(text)
    } catch {
      return null
    }
  })() : null

  if (!response.ok) {
    throw new Error(
      data?.message ||
      data?.detail ||
      text ||
      `Approval request failed (${response.status}).`
    )
  }

  return data
}

export function fetchPendingApprovals(getAccessToken) {
  return approvalRequest(
    '/forecasting/approvals/pending',
    getAccessToken
  )
}

export function submitForecastDecision(
  forecastId,
  decision,
  comments,
  getAccessToken
) {
  return approvalRequest(
    `/forecasting/approvals/${encodeURIComponent(forecastId)}/decision`,
    getAccessToken,
    {
      method: 'POST',
      body: JSON.stringify({ decision, comments }),
    }
  )
}
export function approveForecastRun(runId, getAccessToken) {
  return approvalRequest(
    `/forecasting/approvals/run/${encodeURIComponent(runId)}/approve`,
    getAccessToken,
    {
      method: 'POST',
    }
  )
}

export function rejectProductInRun(runId, productId, comments, getAccessToken) {
  return approvalRequest(
    `/forecasting/approvals/run/${encodeURIComponent(runId)}/product/${encodeURIComponent(productId)}/reject`,
    getAccessToken,
    {
      method: 'POST',
      body: JSON.stringify({ comments }),
    }
  )
}
