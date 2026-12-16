import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchAnalyticsOverview } from '../api/AnalyticsApi'

const FALLBACK_DATA = {
  turnover: 6.2,
  carryingCost: 51500,
  latestActualLabel: 'Nov 2026',
  onTimeDeliveryRate: 96.8,
  forecastAccuracy: 91.2,
  lowStockCount: 2,
  lowStockProducts: ['Organic Green Tea', 'Almond Milk 1L'],
  trends: [
    { month: 'Jun', year: 2026, type: 'actual', inventory: 375000, spend: 202000 },
    { month: 'Jul', year: 2026, type: 'actual', inventory: 365000, spend: 195000 },
    { month: 'Aug', year: 2026, type: 'actual', inventory: 392000, spend: 220000 },
    { month: 'Sep', year: 2026, type: 'actual', inventory: 405000, spend: 235000 },
    { month: 'Oct', year: 2026, type: 'actual', inventory: 420000, spend: 248000 },
    { month: 'Nov', year: 2026, type: 'actual', inventory: 435000, spend: 254000 },
    { month: 'Dec', year: 2026, type: 'forecast', inventory: 452000, spend: 265000 },
    { month: 'Jan', year: 2027, type: 'forecast', inventory: 465000, spend: 274000 },
    { month: 'Feb', year: 2027, type: 'forecast', inventory: 478000, spend: 282000 },
  ],
  kpiOutlook: [
    { label: 'Inventory Turnover Ratio', current: '6.20x', predicted: '6.80x', favorable: true },
    { label: 'Order Fulfillment Rate', current: '96.8%', predicted: '98.2%', favorable: true },
    { label: 'Forecast Accuracy (1 - MAPE)', current: '91.2%', predicted: '92.6%', favorable: true },
    { label: 'Stockout Rate', current: '1.8%', predicted: '1.6%', favorable: true },
  ],
  costOutlook: [
    { month: 'Dec', year: 2026, holding: 56167, ordering: 21800, stockoutCost: 14700, total: 92667 },
    { month: 'Jan', year: 2027, holding: 57571, ordering: 22345, stockoutCost: 13965, total: 93881 },
    { month: 'Feb', year: 2027, holding: 58975, ordering: 22890, stockoutCost: 13230, total: 95095 },
  ],
}

const money = (value) => `Rs. ${Math.round(value || 0).toLocaleString('en-US')}`
const compactMoney = (value) => value >= 1000000
  ? `Rs. ${(value / 1000000).toFixed(1)}m`
  : `Rs. ${Math.round(value / 1000)}k`
const percent = (value) => `${Number(value || 0).toFixed(1)}%`
const total = (items, key) => items.reduce((sum, item) => sum + (item[key] || 0), 0)

function BarChart({ title, description, data, field, isLive }) {
  const max = Math.max(...data.map((item) => item[field] || 0), 1) * 1.16
  const chartHeight = 184
  const chartTop = 20
  const chartBottom = chartTop + chartHeight
  const chartWidth = 600
  const left = 64
  const barGap = (chartWidth - left - 12) / Math.max(data.length, 1)
  const barWidth = Math.min(37, barGap * 0.64)
  const y = (value) => chartBottom - (value / max) * chartHeight

  return (
    <div className="card flex flex-col min-w-0 min-h-[325px]">
      <h2 className="text-[15px] font-extrabold text-ink">{title}</h2>
      <p className="muted text-xs leading-normal">{description}</p>
      <div className="w-full min-w-0 mt-auto overflow-x-auto">
        <svg viewBox="0 0 600 250" className="w-full h-auto block min-w-[400px]" role="img" aria-label={`${title}, actual versus forecast data`}>
          {[0, 0.5, 1].map((part) => {
            const yy = y(max * part)
            return (
              <g key={part}>
                <line x1={left} x2="590" y1={yy} y2={yy} stroke="#e8edf5" />
                <text x={left - 9} y={yy + 4} textAnchor="end" fontSize="11" fill="#75869c">{compactMoney(max * part)}</text>
              </g>
            )
          })}
          {data.map((item, index) => {
            const x = left + index * barGap + (barGap - barWidth) / 2
            const yy = y(item[field] || 0)
            return (
              <g key={`${item.month}-${item.year}`}>
                <rect x={x} y={yy} width={barWidth} height={Math.max(chartBottom - yy, 1)} rx="4" fill={item.type === 'actual' ? '#1677ff' : '#19b38a'} />
                <text x={x + barWidth / 2} y="224" textAnchor="middle" fontSize="11" fill="#75869c">{item.month}</text>
                <title>{`${item.month} ${item.year} — ${item.type === 'actual' ? 'Actual' : 'Forecast'}: ${money(item[field])}`}</title>
              </g>
            )
          })}
        </svg>
      </div>
      <div className="flex items-center gap-5 flex-wrap pt-1 px-0.5 text-muted text-[11px]">
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block w-2.5 h-2.5 rounded-full bg-brand" />
          {isLive ? 'Actual (Neon DB)' : 'Actual (fallback)'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block w-2.5 h-2.5 rounded-full bg-accent" />
          {isLive ? 'Forecast (Neon DB)' : 'Forecast (fallback)'}
        </span>
      </div>
    </div>
  )
}

function Metric({ label, value, footnote, tone = 'neutral' }) {
  return (
    <div className="card min-w-0 min-h-[112px]">
      <p className="muted text-[11px] mb-3">{label}</p>
      <div className="text-[clamp(19px,2vw,26px)] leading-tight font-extrabold tracking-tight text-ink">
        {value}
      </div>
      <p className={`text-[10px] mt-3 ${tone === 'positive' ? 'text-accent font-medium' : 'muted'}`}>
        {footnote}
      </p>
    </div>
  )
}

function exportCsv(filename, rows) {
  const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n')
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function AnalyticsPage() {
  const navigate = useNavigate()
  const [windowSize, setWindowSize] = useState(6)
  const [overview, setOverview] = useState(FALLBACK_DATA)
  const [isLive, setIsLive] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    fetchAnalyticsOverview()
      .then((data) => {
        if (!active) return
        setOverview(data)
        setIsLive(true)
      })
      .catch(() => {
        if (!active) return
        setIsLive(false)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const chartMonths = useMemo(() => {
    const all = overview.trends || []
    if (windowSize === 12) return all
    return all.slice(-windowSize)
  }, [overview.trends, windowSize])

  const nextQuarterCost = total(overview.costOutlook || [], 'total')

  function handleExport() {
    exportCsv('intellistock-analytics-report.csv', [
      [`IntelliStock Analytics — ${isLive ? 'LIVE NEON DATABASE' : 'OFFLINE FALLBACK'}`],
      ['Chart lookback window', `${windowSize} months`],
      ['Inventory turnover (annualized)', Number(overview.turnover).toFixed(2)],
      ['Latest monthly carrying cost (LKR)', overview.carryingCost],
      ['Supplier on-time delivery (%)', Number(overview.onTimeDeliveryRate).toFixed(1)],
      ['Demand forecast accuracy (%)', Number(overview.forecastAccuracy).toFixed(1)],
      [],
      ['Month', 'Year', 'Source', 'Inventory value (LKR)', 'Procurement spend (LKR)'],
      ...chartMonths.map((item) => [item.month, item.year, item.type, item.inventory, item.spend]),
      [],
      ['KPI', 'Current', 'Projected'],
      ...(overview.kpiOutlook || []).map((item) => [item.label, item.current, item.predicted]),
      [],
      ['Forecast month', 'Holding (LKR)', 'Ordering (LKR)', 'Estimated stockout (LKR)', 'Total (LKR)'],
      ...(overview.costOutlook || []).map((item) => [`${item.month} ${item.year}`, item.holding, item.ordering, item.stockoutCost, item.total]),
      ['Quarter total', '', '', '', nextQuarterCost],
    ])
  }

  return (
    <div className="w-full min-w-0 text-ink pb-6 space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap pt-1 pb-1">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[26px] font-extrabold leading-tight text-ink mb-1">
              Analytics Overview
            </h1>
            <span
              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                loading
                  ? 'bg-slate-100 text-slate-500'
                  : isLive
                  ? 'bg-[#eaf8f2] text-[#12775a]'
                  : 'bg-[#fff3da] text-[#9e6104]'
              }`}
            >
              {loading ? 'Syncing...' : isLive ? 'Live Neon DB' : 'Offline Fallback'}
            </span>
          </div>
          <p className="muted text-xs leading-normal">
            Warehouse performance, cost projections and operational decision support.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <label htmlFor="analytics-period" className="text-xs font-semibold text-slate-600">
            Chart view
          </label>
          <select
            id="analytics-period"
            value={windowSize}
            onChange={(e) => setWindowSize(Number(e.target.value))}
            className="border border-line rounded-lg px-3 py-2 bg-white text-ink text-xs font-medium cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand"
          >
            <option value={3}>3 months</option>
            <option value={6}>6 months</option>
            <option value={12}>All months</option>
          </select>
          <button
            type="button"
            onClick={handleExport}
            className="bg-brand hover:bg-[#0958d9] text-white text-xs font-bold rounded-lg px-3.5 py-2.5 transition-colors cursor-pointer"
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <Metric
          label="Inventory turnover · annualized"
          value={`${Number(overview.turnover).toFixed(2)}x`}
          footnote="From kpi_actual (KPI-001)"
        />
        <Metric
          label="Carrying cost · latest actual month"
          value={money(overview.carryingCost)}
          footnote={`${overview.latestActualLabel} · live inventory valuation`}
        />
        <Metric
          label="Order fulfillment & delivery rate"
          value={percent(overview.onTimeDeliveryRate)}
          footnote="Fulfilled & delivered on schedule"
          tone="positive"
        />
        <Metric
          label="Demand forecast accuracy"
          value={percent(overview.forecastAccuracy)}
          footnote="100% − MAPE · historical accuracy"
          tone="positive"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <BarChart
          title="Inventory Value Trend"
          description="Historical inventory valuation versus projected forecast · LKR"
          data={chartMonths}
          field="inventory"
          isLive={isLive}
        />
        <BarChart
          title="Procurement Spend Trend"
          description="Historical purchase order spend versus projected procurement · LKR"
          data={chartMonths}
          field="spend"
          isLive={isLive}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="card min-w-0 min-h-[290px]">
          <div className="mb-3.5">
            <h2 className="text-[15px] font-extrabold text-ink">KPI Outlook - Next Quarter</h2>
            <p className="muted text-xs leading-normal">Tracked KPI actuals versus predicted next-quarter targets.</p>
          </div>
          <div className="overflow-x-auto w-full">
            <table className="w-full min-w-[500px] border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#f4f7fb] text-[#74869c] text-[10px] font-extrabold text-left">
                  <th className="py-2.5 px-2.5 whitespace-nowrap">KPI</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Current</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Projected</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Interpretation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8edf4]">
                {(overview.kpiOutlook || []).map((item) => (
                  <tr key={item.label}>
                    <td className="py-3 px-2.5 whitespace-nowrap">{item.label}</td>
                    <td className="py-3 px-2.5 whitespace-nowrap">{item.current}</td>
                    <td className="py-3 px-2.5 whitespace-nowrap">{item.predicted}</td>
                    <td className="py-3 px-2.5 whitespace-nowrap">
                      <span
                        className={`text-[10px] font-bold px-2 py-1 rounded ${
                          item.favorable
                            ? 'text-[#12775a] bg-[#eaf8f2]'
                            : 'text-[#9e6104] bg-[#fff3da]'
                        }`}
                      >
                        {item.favorable ? 'Favorable' : 'Monitor'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card min-w-0 min-h-[290px]">
          <div className="mb-3.5">
            <h2 className="text-[15px] font-extrabold text-ink">Inventory Cost Outlook - Next Quarter</h2>
            <p className="muted text-xs leading-normal">Holding + ordering + estimated stockout costs · LKR</p>
          </div>
          <div className="overflow-x-auto w-full">
            <table className="w-full min-w-[500px] border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#f4f7fb] text-[#74869c] text-[10px] font-extrabold text-left">
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Month</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Holding</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Ordering</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Stockout*</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8edf4]">
                {(overview.costOutlook || []).map((row) => (
                  <tr key={`${row.month}-${row.year}`}>
                    <td className="py-3 px-2.5 whitespace-nowrap">{row.month} {row.year}</td>
                    <td className="py-3 px-2.5 whitespace-nowrap">{money(row.holding)}</td>
                    <td className="py-3 px-2.5 whitespace-nowrap">{money(row.ordering)}</td>
                    <td className="py-3 px-2.5 whitespace-nowrap">{money(row.stockoutCost)}</td>
                    <td className="py-3 px-2.5 whitespace-nowrap font-extrabold">{money(row.total)}</td>
                  </tr>
                ))}
                <tr className="bg-[#f2f6fc] font-extrabold">
                  <td colSpan={4} className="py-3 px-2.5 whitespace-nowrap">Quarterly total</td>
                  <td className="py-3 px-2.5 whitespace-nowrap">{money(nextQuarterCost)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="muted text-[10px] mt-2.5">*Stockout costs are projected shortage estimates from cost_forecast.</p>
        </section>
      </div>

      <section className="card min-w-0">
        <div className="mb-3.5">
          <h2 className="text-[15px] font-extrabold text-ink">Insights & Recommended Actions</h2>
          <p className="muted text-xs leading-normal">Operational recommendations powered by live Neon inventory and forecast tables.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          <div className="border border-[#e5ecf6] bg-[#fbfcff] p-4 rounded-xl min-w-0">
            <span className="text-[9px] tracking-wider text-[#6180a7] font-extrabold">INVENTORY RISK</span>
            <h3 className="text-[13px] font-bold leading-snug my-2 text-ink">
              {overview.lowStockCount} products at or below reorder threshold
            </h3>
            <p className="text-[11px] text-[#66788e] leading-relaxed mb-3.5">
              {overview.lowStockProducts && overview.lowStockProducts.length > 0
                ? `Flagged items: ${overview.lowStockProducts.join(', ')}.`
                : 'Review current stock positions and replenishment priorities.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('/inventory')}
              className="border border-[#cdddf3] rounded-md px-3 py-2 text-[#195cb1] text-xs font-bold bg-white hover:bg-[#eef5ff] transition-colors cursor-pointer"
            >
              Review inventory
            </button>
          </div>

          <div className="border border-[#e5ecf6] bg-[#fbfcff] p-4 rounded-xl min-w-0">
            <span className="text-[9px] tracking-wider text-[#6180a7] font-extrabold">COST PLANNING</span>
            <h3 className="text-[13px] font-bold leading-snug my-2 text-ink">
              {money(nextQuarterCost)} estimated quarterly inventory cost
            </h3>
            <p className="text-[11px] text-[#66788e] leading-relaxed mb-3.5">
              Review the assumptions behind holding, ordering and possible stockout costs.
            </p>
            <button
              type="button"
              onClick={() => navigate('/what-if')}
              className="border border-[#cdddf3] rounded-md px-3 py-2 text-[#195cb1] text-xs font-bold bg-white hover:bg-[#eef5ff] transition-colors cursor-pointer"
            >
              Open What-If Simulator
            </button>
          </div>

          <div className="border border-[#e5ecf6] bg-[#fbfcff] p-4 rounded-xl min-w-0">
            <span className="text-[9px] tracking-wider text-[#6180a7] font-extrabold">FORECASTING</span>
            <h3 className="text-[13px] font-bold leading-snug my-2 text-ink">
              {percent(overview.forecastAccuracy)} historical accuracy
            </h3>
            <p className="text-[11px] text-[#66788e] leading-relaxed mb-3.5">
              Inspect forecast quality before using demand projections for planning.
            </p>
            <button
              type="button"
              onClick={() => navigate('/forecasting')}
              className="border border-[#cdddf3] rounded-md px-3 py-2 text-[#195cb1] text-xs font-bold bg-white hover:bg-[#eef5ff] transition-colors cursor-pointer"
            >
              Open forecasting
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}