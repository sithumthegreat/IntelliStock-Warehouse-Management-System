const API_BASE_URL =
  import.meta.env.VITE_FORECAST_API_URL || 'http://localhost:8000'

export async function explainForecast({
  productId,
  monthStart,
  asOf,
}) {
  const response = await fetch(`${API_BASE_URL}/explain`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      product_id: productId,
      month_start: monthStart,
      as_of: asOf,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      data.detail || 'Unable to generate SHAP explanation.'
    )
  }

  return data
}