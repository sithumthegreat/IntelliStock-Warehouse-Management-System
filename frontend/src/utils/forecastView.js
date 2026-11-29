// Turns the forecasting service's answer into the shapes the dashboard components expect.
const shortMonth = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })
const longMonth = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })

// Adds up one number per product into one number per month
function totalsByMonth(rows, field) {
  const totals = new Map()
  rows.forEach((r) => totals.set(r.period_start, (totals.get(r.period_start) ?? 0) + r[field]))
  return [...totals.entries()].sort(([a], [b]) => a.localeCompare(b))
}

export function buildDashboard(result, monthIndex = 0) {
  const names = result.product_names ?? {}
  const history = totalsByMonth(result.history, 'quantity')
  const forecast = totalsByMonth(result.forecasts, 'predicted_demand')
  const baseYear = (history[0] ?? forecast[0])[0].slice(0, 4)
  const label = (iso) => shortMonth(iso) + (iso.slice(0, 4) === baseYear ? '' : ` ’${iso.slice(2, 4)}`)

  const chart = [
    ...history.map(([start, value]) => ({ month: label(start), value: Math.round(value), forecast: false })),
    ...forecast.map(([start, value]) => ({ month: label(start), value: Math.round(value), forecast: true })),
  ]

  const months = forecast.map(([start]) => ({ start, label: longMonth(start) }))
  const chosen = months[Math.min(monthIndex, months.length - 1)]
  const products = result.forecasts
    .filter((r) => r.period_start === chosen.start)
    .map((r) => ({
      name: names[r.product_id] ?? r.product_id,
      forecast: Math.round(r.predicted_demand),
      low: Math.round(r.lower_bound),
      high: Math.round(r.upper_bound),
      confidence: Math.round(r.confidence_score * 100),
    }))

  const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length
  const blend = result.backtest.filter((r) => r.model === 'Blend (best 2)')
  const stats = [
    { label: 'Forecast horizon', value: `${months.length} months`, note: `Monthly totals · up to ${result.weeks_ahead} weeks ahead` },
    {
      label: 'Average confidence',
      value: `${Math.round(mean(result.forecasts.map((r) => r.confidence_score)) * 100)}%`,
      note: 'Across all products and months',
    },
    {
      label: 'Blend error (MAE)',
      value: mean(blend.map((r) => r.mae)).toFixed(1),
      note: 'Units per week, tested 4 weeks ahead',
    },
  ]

  return { stats, chart, months, products, chosenLabel: chosen.label }
}