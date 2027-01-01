import { useEffect, useMemo, useState } from 'react'
import SHAPWaterfall from '../../components/SHAPWaterfall'
import { explainForecast } from '../../services/shapApi'
import Badge from '../../components/Badge'
import Card from '../../components/Card'
import DemandChart from '../../components/DemandChart'
import StatCard from '../../components/StatCard'
import Table from '../../components/Table'
import { useAuth } from '../../context/AuthContext'
import { fetchApprovedForecasts } from '../../api/ForecastHistoryApi'
import { getMonthlySales } from '../../services/forecastApi'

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
    return productIds.map((id) => productNames[id] ?? id).join(', ')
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

export default function DashboardTab({ events = [], onGoToApproval }) {
  const { getAccessToken } = useAuth()

  const [approvedForecasts, setApprovedForecasts] = useState([])
  const [historicalSales, setHistoricalSales] = useState([])
  const [forecastLoading, setForecastLoading] = useState(true)
  const [salesLoading, setSalesLoading] = useState(true)
  const [forecastError, setForecastError] = useState('')
  const [salesError, setSalesError] = useState('')

  const [monthStart, setMonthStart] = useState('')
  const [selectedProductId, setSelectedProductId] = useState('')
  const [selectedSeasonalProductId, setSelectedSeasonalProductId] = useState('')
  const [selectedShapProductId, setSelectedShapProductId] = useState('')
  const [selectedShapMonthStart, setSelectedShapMonthStart] = useState('')

  const [shapExplanation, setShapExplanation] = useState(null)
  const [shapLoading, setShapLoading] = useState(false)
  const [shapError, setShapError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadApprovedForecasts() {
      setForecastLoading(true)
      setForecastError('')

      try {
        const data = await fetchApprovedForecasts(getAccessToken)

        if (!cancelled) {
          setApprovedForecasts(Array.isArray(data) ? data : [])
        }
      } catch (error) {
        if (!cancelled) {
          setForecastError(error.message || 'Unable to load approved forecasts.')
          setApprovedForecasts([])
        }
      } finally {
        if (!cancelled) setForecastLoading(false)
      }
    }

    loadApprovedForecasts()

    return () => {
      cancelled = true
    }
  }, [getAccessToken])

  useEffect(() => {
    let cancelled = false

    async function loadHistoricalSales() {
      setSalesLoading(true)
      setSalesError('')

      try {
        const data = await getMonthlySales()

        if (!cancelled) {
          setHistoricalSales(Array.isArray(data) ? data : [])
        }
      } catch (error) {
        if (!cancelled) {
          setSalesError(error.message || 'Unable to load historical sales.')
          setHistoricalSales([])
        }
      } finally {
        if (!cancelled) setSalesLoading(false)
      }
    }

    loadHistoricalSales()

    return () => {
      cancelled = true
    }
  }, [])

  const productNames = useMemo(() => {
    const names = {}

    historicalSales.forEach((row) => {
      if (row.product_id && row.product_name) {
        names[row.product_id] = row.product_name
      }
    })

    approvedForecasts.forEach((row) => {
      if (row.productId && row.productName) {
        names[row.productId] = row.productName
      }
    })

    return names
  }, [historicalSales, approvedForecasts])

  const availableProducts = useMemo(() => {
    const ids = new Set([
      ...historicalSales.map((row) => row.product_id),
      ...approvedForecasts.map((row) => row.productId),
    ])

    return [...ids]
      .filter(Boolean)
      .sort()
      .map((id) => ({
        id,
        name: productNames[id] ?? id,
      }))
  }, [historicalSales, approvedForecasts, productNames])

  const activeProductId = availableProducts.some(
    (product) => product.id === selectedProductId
  )
    ? selectedProductId
    : availableProducts[0]?.id ?? ''

  const activeSeasonalProductId = availableProducts.some(
    (product) => product.id === selectedSeasonalProductId
  )
    ? selectedSeasonalProductId
    : availableProducts[0]?.id ?? ''

  const approvedMonths = useMemo(
    () => [...new Set(
      approvedForecasts
        .filter((row) => row.status === 'APPROVED')
        .map((row) => row.periodStart)
        .filter(Boolean)
    )].sort(),
    [approvedForecasts]
  )

  const activeMonthStart = approvedMonths.includes(monthStart)
    ? monthStart
    : approvedMonths[0] ?? ''

  const shapMonths = approvedMonths

  const shapProductId = availableProducts.some(
    (product) => product.id === selectedShapProductId
  )
    ? selectedShapProductId
    : availableProducts.find((product) =>
        approvedForecasts.some(
          (row) => row.productId === product.id && row.status === 'APPROVED'
        )
      )?.id ?? ''

  const shapMonthStart = shapMonths.includes(selectedShapMonthStart)
    ? selectedShapMonthStart
    : shapMonths[0] ?? ''

  useEffect(() => {
    if (!shapProductId || !shapMonthStart) {
      setShapExplanation(null)
      setShapError('')
      setShapLoading(false)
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

        if (!cancelled) setShapExplanation(explanation)
      } catch (error) {
        if (!cancelled) setShapError(error.message)
      } finally {
        if (!cancelled) setShapLoading(false)
      }
    }

    loadExplanation()

    return () => {
      cancelled = true
    }
  }, [shapProductId, shapMonthStart])

  const productDemandChart = useMemo(() => {
    if (!activeProductId) return []

    const history = historicalSales
      .filter((row) => row.product_id === activeProductId)
      .map((row) => ({
        month: formatMonth(row.period_start),
        start: row.period_start,
        value: Math.round(Number(row.quantity)),
        forecast: false,
      }))

    const forecasts = approvedForecasts
      .filter((row) =>
        row.productId === activeProductId && row.status === 'APPROVED'
      )
      .map((row) => ({
        month: formatMonth(row.periodStart),
        start: row.periodStart,
        value: Math.round(Number(row.predictedDemand)),
        forecast: true,
      }))

    return [...history, ...forecasts].sort((a, b) =>
      a.start.localeCompare(b.start)
    )
  }, [historicalSales, approvedForecasts, activeProductId])

  const seasonalDemandChart = useMemo(() => {
    if (!activeSeasonalProductId) return []

    const history = historicalSales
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
  }, [historicalSales, activeSeasonalProductId])

  const approvedForMonth = useMemo(
    () => approvedForecasts.filter(
      (row) =>
        row.status === 'APPROVED' &&
        row.periodStart === activeMonthStart
    ),
    [approvedForecasts, activeMonthStart]
  )

  const forecastProducts = approvedForMonth.map((row) => ({
    name: row.productName ?? row.productId,
    forecast: Math.round(Number(row.predictedDemand)),
    low: Math.round(Number(row.lowerBound)),
    high: Math.round(Number(row.upperBound)),
    confidence: Math.round(Number(row.confidenceScore) * 100),
  }))

  const averageConfidence = approvedForecasts.length
    ? Math.round(
        approvedForecasts.reduce(
          (sum, row) => sum + Number(row.confidenceScore ?? 0),
          0
        ) / approvedForecasts.length * 100
      )
    : 0

  const eventColumns = [
    { header: 'Event', cell: (e) => <b>{e.name}</b> },
    { header: 'Type', cell: (e) => e.type },
    { header: 'Period', cell: (e) => `${formatDate(e.startDate)} – ${formatDate(e.endDate)}` },
    {
      header: 'Affected products',
      cell: (e) => (
        <span className="text-xs">
          {getAffectedProducts(e, productNames)}
        </span>
      ),
    },
    {
      header: 'Expected impact',
      cell: (e) => `${e.impact > 0 ? '+' : ''}${e.impact}% expected demand`,
    },
  ]

  const stats = [
    {
      label: 'Forecast horizon',
      value: `${approvedMonths.length} months`,
      note: 'Approved forecast periods',
    },
    {
      label: 'Average confidence',
      value: approvedForecasts.length ? `${averageConfidence}%` : '—',
      note: 'Across approved forecasts',
    },
    {
      label: 'Approved forecast records',
      value: approvedForecasts.length.toLocaleString(),
      note: 'Approved records only',
    },
  ]

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      {forecastLoading && (
        <p className="text-sm text-muted">Loading approved forecasts...</p>
      )}

      {forecastError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          Could not load approved forecasts: {forecastError}
        </div>
      )}

      {salesError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          Could not load historical sales: {salesError}
        </div>
      )}

      <Card
        title="Demand forecast"
        subtitle={
          activeProductId
            ? `Monthly demand for ${availableProducts.find((p) => p.id === activeProductId)?.name ?? 'selected product'}. Blue bars show historical sales; green bars show approved forecasts.`
            : 'Historical sales and approved forecasts will appear here when available.'
        }
        action={
          availableProducts.length > 0 && (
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
          )
        }
      >
        {productDemandChart.length > 0 ? (
          <DemandChart data={productDemandChart} />
        ) : (
          <p className="py-10 text-center text-sm text-muted">
            {salesLoading
              ? 'Loading historical sales...'
              : 'No historical sales or approved forecasts are available for this product.'}
          </p>
        )}

        <div className="mt-4 rounded-[10px] border border-[#cfe0ff] bg-[#f2f7ff] p-3.5 text-xs leading-relaxed text-[#2a4a85]">
          <b>Forecast approval policy</b>
          <br />
          Only approved forecasts are displayed in this dashboard. Newly
          generated forecasts remain excluded until they are approved.
        </div>
      </Card>

      <Card
        title="Seasonal trends & context impact"
        subtitle={
          activeSeasonalProductId
            ? `Historical monthly demand pattern for ${availableProducts.find((p) => p.id === activeSeasonalProductId)?.name ?? 'the selected product'}. Index 100 represents its average demand across the available months.`
            : 'Historical monthly demand patterns will appear here.'
        }
        action={
          availableProducts.length > 0 && (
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
          )
        }
      >
        {seasonalDemandChart.length > 0 ? (
          <DemandChart
            data={seasonalDemandChart}
            pastLabel="Historical demand index"
            futureLabel="Forecast"
            unit=""
            height={240}
          />
        ) : (
          <p className="py-10 text-center text-sm text-muted">
            {salesLoading
              ? 'Loading historical sales...'
              : 'No historical monthly sales data is available for this product.'}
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
            activeMonthStart
              ? `Approved demand for ${formatMonth(activeMonthStart)} with an 80% range and confidence`
              : 'Product forecasts will appear here after approval.'
          }
          action={
            approvedMonths.length > 0 && (
              <select
                value={activeMonthStart}
                onChange={(e) => setMonthStart(e.target.value)}
                className="rounded-lg border border-[#e5eaf2] bg-white px-3 py-2 text-xs font-semibold"
              >
                {approvedMonths.map((month) => (
                  <option key={month} value={month}>
                    {formatMonth(month)}
                  </option>
                ))}
              </select>
            )
          }
        >
          {forecastProducts.length > 0 ? (
            <Table columns={productColumns} rows={forecastProducts} />
          ) : (
            <div className="py-10 text-center">
              <p className="text-sm text-muted">
                No approved forecasts are available for this period.
              </p>
              {onGoToApproval && (
                <button
                  onClick={onGoToApproval}
                  className="mt-3 cursor-pointer rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[#f3f6fb]"
                >
                  Go to approval
                </button>
              )}
            </div>
          )}
        </Card>

        <Card
          title="Explainability (SHAP)"
          subtitle="Waterfall explanation of the selected approved forecast"
        >
          {shapMonths.length > 0 && shapProductId ? (
            <>
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-xs font-semibold">
                  Product
                  <select
                    value={shapProductId}
                    onChange={(e) => setSelectedShapProductId(e.target.value)}
                    className="w-full rounded-lg border border-[#e5eaf2] bg-white px-3 py-2 text-xs"
                  >
                    {availableProducts
                      .filter((product) =>
                        approvedForecasts.some(
                          (row) =>
                            row.productId === product.id &&
                            row.status === 'APPROVED'
                        )
                      )
                      .map((product) => (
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
              ) : null}
            </>
          ) : (
            <div className="py-10 text-center text-sm text-muted">
              SHAP explanations will be available when approved forecasts exist.
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}