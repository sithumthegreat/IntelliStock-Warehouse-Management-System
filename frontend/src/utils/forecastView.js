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
    { label: 'Forecast horizon', value: `${months.length} months`, note: `${months.length} monthly periods · ${months[0].label} – ${months[months.length - 1].label}` },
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
const BLEND = 'Blend (best 2)'

// Turns the backtest scores into the tables of the Models tab
export function buildModels(result) {
  const names = result.product_names ?? {}
  const rows = result.backtest
  const products = [...new Set(rows.map((r) => r.product_id))]
  const singleModels = [...new Set(rows.filter((r) => r.model !== BLEND).map((r) => r.model))]
  const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length

  // the most accurate single model for each product
  const bestSingle = Object.fromEntries(
    products.map((p) => [
      p,
      rows.filter((r) => r.product_id === p && r.model !== BLEND).sort((a, b) => a.mae - b.mae)[0],
    ]),
  )

  const comparison = [...singleModels, BLEND]
    .map((model) => {
      const own = rows.filter((r) => r.model === model)
      const isBlend = model === BLEND
      return {
        model,
        isBlend,
        mae: mean(own.map((r) => r.mae)),
        rmse: mean(own.map((r) => r.rmse)),
        mape: mean(own.map((r) => r.mape)) * 100,
        wins: isBlend ? null : products.filter((p) => bestSingle[p].model === model).length,
        inBlend: isBlend ? null : products.filter((p) => (result.blend_weights[p]?.[model] ?? 0) > 0).length,
      }
    })
    .sort((a, b) => a.mae - b.mae)

  const perProduct = products.map((p) => {
    const blend = rows.find((r) => r.product_id === p && r.model === BLEND)
    return {
      name: names[p] ?? p,
      best: bestSingle[p].model,
      bestMae: bestSingle[p].mae,
      mix: Object.entries(result.blend_weights[p])
        .map(([model, weight]) => `${model} ${Math.round(weight * 100)}%`)
        .join(', '),
      blendMae: blend.mae,
      blendMape: blend.mape * 100,
    }
  })

  return {
    comparison,
    perProduct,
    products: products.length,
    tests: rows[0]?.tests ?? 0,
    modelCount: singleModels.length,
    blend: comparison.find((c) => c.isBlend),
  }
}