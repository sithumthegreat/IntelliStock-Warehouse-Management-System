// All calls to the forecasting service live here, so the screens never know where it runs.
// Later, when Spring Boot sits in front, only this file changes.
const BASE_URL = import.meta.env.VITE_FORECAST_API_URL ?? 'http://localhost:8000'

async function request(path, options) {
  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, options)
  } catch {
    throw new Error('Cannot reach the forecasting service. Is it running on port 8000?')
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(
      typeof body.detail === 'string' ? body.detail : `The forecasting service returned an error (${response.status}).`,
    )
  }
  return response.json()
}

export const runForecastFromDatabase = (months = 3) =>
  request(`/forecast/from-database?months=${months}`, { method: 'POST' })

const postJson = (path, body) =>
  request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

export const listProducts = () => request('/products')
export const getSalesSummary = () => request('/sales/summary')
export const getMonthlySales = () => request('/sales/monthly')
export const listImports = () => request('/imports')
export const importSales = ({ fileName, content, excludeLines }) =>
  postJson('/imports', { file_name: fileName, content, exclude_lines: excludeLines })