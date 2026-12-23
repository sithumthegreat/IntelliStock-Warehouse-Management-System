const API_BASE =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'

async function businessEventRequest(path, getAccessToken, options = {}) {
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
    throw new Error(
      'Cannot reach the IntelliStock backend. Ensure Spring Boot is running on port 8080.'
    )
  }

  if (!response.ok) {
    const data = await response.json().catch(() => null)

    throw new Error(
      data?.detail ||
      data?.message ||
      `Business event request failed (${response.status}).`
    )
  }

  if (response.status === 204) return null

  return response.json()
}

function toFrontendEvent(dto) {
  const productImpacts = dto.productImpacts || []
  const singleProductImpact =
    productImpacts.length === 1 ? productImpacts[0] : null

  const effectiveImpactFactor = singleProductImpact
    ? singleProductImpact.impactFactor
    : dto.impactFactor

  return {
    id: dto.eventId,
    eventId: dto.eventId,
    name: dto.name,
    type: dto.type,
    startDate: dto.startDate,
    endDate: dto.endDate,
    impact: Math.round((effectiveImpactFactor - 1) * 10000) / 100,
    productId: singleProductImpact
      ? singleProductImpact.productId
      : 'ALL',
    productImpacts,
  }
}

function toBackendEvent(event) {
  const impact = Number(event.impact)
  const impactFactor = 1 + impact / 100
  const isProductSpecific =
    event.productId && event.productId !== 'ALL'

  return {
    name: event.name,
    type: event.type,
    startDate: event.startDate,
    endDate: event.endDate,
    impactFactor: isProductSpecific ? 1.0 : impactFactor,
    productImpacts: isProductSpecific
      ? [{
          productId: event.productId,
          impactFactor,
        }]
      : [],
  }
}

export async function fetchBusinessEvents(getAccessToken) {
  const data = await businessEventRequest(
    '/forecasting/business-events',
    getAccessToken
  )

  return data.map(toFrontendEvent)
}

export async function createBusinessEvent(event, getAccessToken) {
  const data = await businessEventRequest(
    '/forecasting/business-events',
    getAccessToken,
    {
      method: 'POST',
      body: JSON.stringify(toBackendEvent(event)),
    }
  )

  return toFrontendEvent(data)
}

export async function deleteBusinessEvent(eventId, getAccessToken) {
  return businessEventRequest(
    `/forecasting/business-events/${encodeURIComponent(eventId)}`,
    getAccessToken,
    { method: 'DELETE' }
  )
}