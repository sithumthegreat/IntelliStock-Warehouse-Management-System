import { useEffect, useMemo, useState } from 'react'
import SHAPWaterfall from '../../components/SHAPWaterfall'
import { explainForecast } from '../../services/shapApi'
import Badge from '../../components/Badge'
import Card from '../../components/Card'
import DemandChart from '../../components/DemandChart'
import StatCard from '../../components/StatCard'
import Table from '../../components/Table'
import { useForecast } from '../../context/ForecastContext'
import {
  chartData,
  explainSummary,
  forecastProducts,
  summaryStats,
} from '../../data/forecastData'
import { buildDashboard } from '../../utils/forecastView'

const formatDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

const formatMonth = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })

const getAffectedProducts = (event, productNames = {}) => {
  const impacts =
    event.productImpacts ??
    event.product_impacts ??
    event.product_impacts_list ??
    []

  if (Array.isArray(impacts) && impacts.length > 0) {
    return impacts.map((item) => {
      const id = item.productId ?? item.product_id
      const name =
        item.productName ??
        item.product_name ??
        productNames[id] ??
        id ??
        'Unknown product'

      const factor =
        item.impactFactor ??
        item.productImpactFactor ??
        item.product_impact_factor

      const impactLabel =
        factor !== undefined && factor !== null
          ? ` (${factor > 1 ? '+' : ''}${Number(factor).toFixed(2)}x)`
          : ''

      return `${name}${impactLabel}`
    }).join(', ')
  }

  const productId = event.productId ?? event.product_id

  if (productId === 'ALL') return 'All products'

  if (productId) {
    return productNames[productId] ?? productId
  }

  const productIds = event.productIds ?? event.product_ids

  if (Array.isArray(productIds) && productIds.length > 0) {
    return productIds
      .map((id) => productNames[id] ?? id)
      .join(', ')
  }

  return 'Not specified'
}

const productColumns = [
  { header: 'Product', cell: (p) => <b>{p.name}</b> },
  { header: 'Forecast (units)', cell: (p) => p.forecast.toLocaleString() },
  { header: 'Interval', cell: (p) => `${p.low.toLocaleString()} – ${p.high.toLocaleString()}` },
  {
    header: 'Confidence',
    cell: (p) => (
      <Badge tone={p.confidence >= 85 ? 'green' : 'amber'}>
        {p.confidence >= 85 ? 'High' : 'Low'} confidence · {p.confidence}%
      </Badge>
    ),
  },
]

export default function DashboardTab({ events, onGoToApproval }) {
  const { result } = useForecast()

  const eventColumns = [
    { header: 'Event', cell: (e) => <b>{e.name}</b> },
    { header: 'Type', cell: (e) => e.type },
    { header: 'Period', cell: (e) => `${formatDate(e.startDate)} – ${formatDate(e.endDate)}` },
    {
      header: 'Affected products',
      cell: (e) => (
        <span className="text-xs">
          {getAffectedProducts(e, result?.product_names ?? {})}
        </span>
      ),
    },
    {
      header: 'Expected impact',
      cell: (e) => `${e.impact > 0 ? '+' : ''}${e.impact}% expected demand`,
    },
  ]
  const [monthIndex, setMonthIndex] = useState(0)
  const [selectedProductId, setSelectedProductId] = useState('')
  const [selectedSeasonalProductId, setSelectedSeasonalProductId] = useState('')

  const live = result ? buildDashboard(result, monthIndex) : null

  const availableProducts = useMemo(() => {
    if (!result) return []

    const ids = [...new Set(
      result.forecasts.map((row) => row.product_id)
    )]

    return ids.map((id) => ({
      id,
      name: result.product_names?.[id] ?? id,
    }))
  }, [result])

  const activeProductId =
    availableProducts.some((p) => p.id === selectedProductId)
      ? selectedProductId
      : availableProducts[0]?.id ?? ''
  const shapMonths = useMemo(() => {
    if (!result) return []

    return [...new Set(
      result.forecasts.map((row) => row.period_start)
    )].sort()
  }, [result])

  const [selectedShapProductId, setSelectedShapProductId] = useState('')
  const [selectedShapMonthStart, setSelectedShapMonthStart] = useState('')
  const [shapExplanation, setShapExplanation] = useState(null)
  const [shapLoading, setShapLoading] = useState(false)
  const [shapError, setShapError] = useState('')

  const shapProductId = availableProducts.some(
    (product) => product.id === selectedShapProductId
  )
    ? selectedShapProductId
    : activeProductId

  const shapMonthStart = shapMonths.includes(selectedShapMonthStart)
    ? selectedShapMonthStart
    : shapMonths[0] ?? ''

  useEffect(() => {
    if (!shapProductId || !shapMonthStart) {
      setShapExplanation(null)
      return
    }

    let cancelled = false

    async function loadExplanation() {
      setShapLoading(true)
      setShapError('')
      setShapExplanation(null)

      try {
        const explanation = await explainForecast({
          productId: shapProductId,
          monthStart: shapMonthStart,
        })

        if (!cancelled) {
          setShapExplanation(explanation)
        }
      } catch (error) {
        if (!cancelled) {
          setShapError(error.message)
        }
      } finally {
        if (!cancelled) {
          setShapLoading(false)
        }
      }
    }

    loadExplanation()

    return () => {
      cancelled = true
    }
  }, [shapProductId, shapMonthStart])


  const productDemandChart = useMemo(() => {
    if (!result || !activeProductId) return []

    const history = result.history
      .filter((row) => row.product_id === activeProductId)
      .map((row) => ({
        month: formatMonth(row.period_start),
        start: row.period_start,
        value: Math.round(row.quantity),
        forecast: false,
      }))

    const forecasts = result.forecasts
      .filter((row) => row.product_id === activeProductId)
      .map((row) => ({
        month: formatMonth(row.period_start),
        start: row.period_start,
        value: Math.round(row.predicted_demand),
        forecast: true,
      }))

    return [...history, ...forecasts].sort((a, b) =>
      a.start.localeCompare(b.start)
    )
  }, [result, activeProductId])

  const activeSeasonalProductId =
    availableProducts.some((p) => p.id === selectedSeasonalProductId)
      ? selectedSeasonalProductId
      : availableProducts[0]?.id ?? ''

  const seasonalDemandChart = useMemo(() => {
    if (!result || !activeSeasonalProductId) return []

    const history = result.history
      .filter((row) => row.product_id === activeSeasonalProductId)
      .sort((a, b) => a.period_start.localeCompare(b.period_start))

    if (!history.length) return []

    const averageDemand =
      history.reduce((sum, row) => sum + Number(row.quantity), 0) /
      history.length

    if (!averageDemand) return []

    return history.map((row) => ({
      month: formatMonth(row.period_start),
      start: row.period_start,
      value: Math.round((Number(row.quantity) / averageDemand) * 100),
      forecast: false,
    }))
  }, [result, activeSeasonalProductId])

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        {(live ? live.stats : summaryStats).map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <Card
        title="Demand forecast"
        subtitle={
          live
            ? `Monthly demand for ${availableProducts.find((p) => p.id === activeProductId)?.name ?? 'selected product'}. Blue bars show historical sales; green bars show forecast demand.`
            : 'Sample data. Run a forecast above to see real predictions.'
        }
        action={
          live ? (
            <select
              value={activeProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="rounded-lg border border-[#e5eaf2] bg-white px-3 py-2 text-xs font-semibold"
            >
              {availableProducts.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          ) : (
            <button
              onClick={onGoToApproval}
              className="cursor-pointer rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[#f3f6fb]"
            >
              Go to approval
            </button>
          )
        }
      >
        <DemandChart
          data={live ? productDemandChart : chartData}
        />

        <div className="mt-4 rounded-[10px] border border-[#cfe0ff] bg-[#f2f7ff] p-3.5 text-xs leading-relaxed text-[#2a4a85]">
          <b>Explainability summary</b>
          <br />
          {live
            ? "Each product's forecast blends its two best-scoring models. The range is an 80% range based on how wrong past forecasts were."
            : explainSummary}
        </div>
      </Card>

      <Card
        title="Seasonal trends & context impact"
        subtitle={
          result
            ? `Historical monthly demand pattern for ${availableProducts.find((p) => p.id === activeSeasonalProductId)?.name ?? 'the selected product'}. Index 100 represents its average demand across the available months.`
            : 'Run a forecast to view product-specific historical demand patterns.'
        }
        action={
          result && availableProducts.length > 0 ? (
            <select
              value={activeSeasonalProductId}
              onChange={(e) => setSelectedSeasonalProductId(e.target.value)}
              className="rounded-lg border border-[#e5eaf2] bg-white px-3 py-2 text-xs font-semibold"
            >
              {availableProducts.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          ) : null
        }
      >
        {result ? (
          seasonalDemandChart.length > 0 ? (
            <DemandChart
              data={seasonalDemandChart}
              pastLabel="Historical demand index"
              unit=""
              height={240}
            />
          ) : (
            <p className="py-10 text-center text-sm text-muted">
              No historical monthly sales data is available for this product.
            </p>
          )
        ) : (
          <p className="py-10 text-center text-sm text-muted">
            Generate a forecast to load historical product data.
          </p>
        )}

        <div className="mt-4">
          <Table columns={eventColumns} rows={events} />
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card
          title="Forecast by product"
          subtitle={
            live
              ? `Demand for ${live.chosenLabel} with an 80% range and confidence`
              : 'Sample data. Next-month demand with confidence interval and score'
          }
          action={
            live && (
              <select
                value={monthIndex}
                onChange={(e) => setMonthIndex(Number(e.target.value))}
                className="rounded-lg border border-[#e5eaf2] bg-white px-3 py-2 text-xs font-semibold"
              >
                {live.months.map((m, i) => (
                  <option key={m.start} value={i}>
                    {m.label}
                  </option>
                ))}
              </select>
            )
          }
        >
          <Table columns={productColumns} rows={live ? live.products : forecastProducts} />
        </Card>

        <Card
          title="Explainability (SHAP)"
          subtitle="Waterfall explanation of the selected product's forecast"
        >
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-semibold">
              Product
              <select
                value={shapProductId}
                onChange={(e) => setSelectedShapProductId(e.target.value)}
                className="w-full rounded-lg border border-[#e5eaf2] bg-white px-3 py-2 text-xs"
              >
                {availableProducts.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-semibold">
              Forecast month
              <select
                value={shapMonthStart}
                onChange={(e) => setSelectedShapMonthStart(e.target.value)}
                className="w-full rounded-lg border border-[#e5eaf2] bg-white px-3 py-2 text-xs"
              >
                {shapMonths.map((month) => (
                  <option key={month} value={month}>
                    {formatMonth(month)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {shapLoading ? (
            <div className="py-12 text-center text-sm text-muted">
              Generating SHAP explanation. This may take a little while...
            </div>
          ) : shapError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              Could not load SHAP explanation: {shapError}
            </div>
          ) : shapExplanation ? (
            <>
              <SHAPWaterfall explanation={shapExplanation} />

              <div className="mt-4 rounded-[10px] border border-[#cfe0ff] bg-[#f2f7ff] p-3.5 text-xs leading-relaxed text-[#2a4a85]">
                This explanation describes the base adaptive ensemble before
                business-event adjustments. Positive contributions increase
                predicted demand; negative contributions decrease it.
              </div>
            </>
          ) : (
            <div className="py-10 text-center text-sm text-muted">
              Run a forecast to view its SHAP explanation.
            </div>
          )}
        </Card>      </div>
    </div>
  )
}