import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

/*
DASHBOARD PAGE
Owner: dahami dias (Index: 245022A)
Purpose: This component displays executive KPI summaries, monthly demand vs. forecast
trends, SKU stock health distribution, low/out-of-stock alerts, open purchase orders,
and pending retail requests.
*/

// ============================================================================
// BASE DATA
// ============================================================================
const INVENTORY_ITEMS = [
  { sku: 'SKU-1001', product: 'Premium Arabica Coffee', category: 'Beverages', available: 1280, safetyStock: 400, unitCost: 120, status: 'Healthy' },
  { sku: 'SKU-1002', product: 'Organic Green Tea', category: 'Beverages', available: 185, safetyStock: 250, unitCost: 180, status: 'Low stock' },
  { sku: 'SKU-1003', product: 'Wholegrain Crackers', category: 'Snacks', available: 740, safetyStock: 200, unitCost: 110, status: 'Healthy' },
  { sku: 'SKU-1004', product: 'Almond Milk 1L', category: 'Dairy alternatives', available: 0, safetyStock: 180, unitCost: 340, status: 'Out of stock' },
  { sku: 'SKU-1005', product: 'Dark Chocolate 70%', category: 'Confectionery', available: 360, safetyStock: 150, unitCost: 220, status: 'Healthy' },
  { sku: 'SKU-1006', product: 'Oat Cookies', category: 'Snacks', available: 184, safetyStock: 200, unitCost: 145, status: 'Low stock' },
  { sku: 'SKU-1007', product: 'Sparkling Water', category: 'Beverages', available: 980, safetyStock: 300, unitCost: 85, status: 'Healthy' },
]

const DEMAND_SERIES_BY_SKU = {
  'SKU-1002': [
    { month: 'May', value: 112, forecast: false },
    { month: 'Jun', value: 180, forecast: false },
    { month: 'Jul', value: 148, forecast: false },
    { month: 'Aug', value: 248, forecast: false },
    { month: 'Sep', value: 298, forecast: false },
    { month: 'Oct', value: 346, forecast: false },
    { month: 'Nov', value: 372, forecast: true },
    { month: 'Dec', value: 412, forecast: true },
  ],
  'SKU-1001': [
    { month: 'May', value: 290, forecast: false },
    { month: 'Jun', value: 315, forecast: false },
    { month: 'Jul', value: 305, forecast: false },
    { month: 'Aug', value: 350, forecast: false },
    { month: 'Sep', value: 380, forecast: false },
    { month: 'Oct', value: 410, forecast: false },
    { month: 'Nov', value: 435, forecast: true },
    { month: 'Dec', value: 465, forecast: true },
  ],
  'SKU-1004': [
    { month: 'May', value: 140, forecast: false },
    { month: 'Jun', value: 155, forecast: false },
    { month: 'Jul', value: 168, forecast: false },
    { month: 'Aug', value: 190, forecast: false },
    { month: 'Sep', value: 215, forecast: false },
    { month: 'Oct', value: 230, forecast: false },
    { month: 'Nov', value: 248, forecast: true },
    { month: 'Dec', value: 270, forecast: true },
  ],
  'SKU-1006': [
    { month: 'May', value: 130, forecast: false },
    { month: 'Jun', value: 142, forecast: false },
    { month: 'Jul', value: 138, forecast: false },
    { month: 'Aug', value: 164, forecast: false },
    { month: 'Sep', value: 178, forecast: false },
    { month: 'Oct', value: 192, forecast: false },
    { month: 'Nov', value: 205, forecast: true },
    { month: 'Dec', value: 224, forecast: true },
  ],
}

const DEFAULT_SERIES = [
  { month: 'May', value: 160, forecast: false },
  { month: 'Jun', value: 185, forecast: false },
  { month: 'Jul', value: 175, forecast: false },
  { month: 'Aug', value: 210, forecast: false },
  { month: 'Sep', value: 235, forecast: false },
  { month: 'Oct', value: 260, forecast: false },
  { month: 'Nov', value: 280, forecast: true },
  { month: 'Dec', value: 305, forecast: true },
]

const OPEN_PURCHASE_ORDERS = [
  { id: 'PO-2026-041', supplier: 'Dlakiri Wholesale Ltd.', value: 186000, status: 'Awaiting response' },
  { id: 'PO-2026-039', supplier: 'Lanka Consumer Goods', value: 221500, status: 'In transit' },
]

const PENDING_REQUESTS = [
  { id: 'REQ-108', product: 'Organic Green Tea', units: 80 },
  { id: 'REQ-109', product: 'Almond Milk 1L', units: 50 },
]

// ============================================================================
// ZONE 2 COMPONENT: DEMAND OVERVIEW SVG CHART
// ============================================================================
function DemandOverviewChart({ data }) {
  const width = 560
  const height = 220
  const padLeft = 38
  const padRight = 22
  const padTop = 26
  const padBottom = 32

  const maxVal = Math.max(400, ...data.map((d) => d.value))
  const yTicks = [0, 100, 200, 300, 400]
  const chartW = width - padLeft - padRight
  const chartH = height - padTop - padBottom

  const getX = (idx) =>
    data.length === 1 ? padLeft + chartW / 2 : padLeft + (idx / (data.length - 1)) * chartW
  const getY = (val) => padTop + chartH - (Math.min(val, maxVal) / maxVal) * chartH

  const points = data.map((d, idx) => ({ ...d, x: getX(idx), y: getY(d.value), idx }))
  const actualPoints = points.filter((p) => !p.forecast)
  const lastActual = actualPoints[actualPoints.length - 1]
  const forecastPoints = lastActual
    ? [lastActual, ...points.filter((p) => p.forecast)]
    : points.filter((p) => p.forecast)

  const toPolyline = (pts) => pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56 overflow-visible">
        {yTicks.map((tick) => {
          const y = getY(tick)
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#f1f5f9"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px]"
              >
                {tick}
              </text>
            </g>
          )
        })}

        {lastActual && forecastPoints.length > 1 && (
          <g>
            <line
              x1={lastActual.x}
              y1={padTop - 8}
              x2={lastActual.x}
              y2={padTop + chartH}
              stroke="#86efac"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <text
              x={lastActual.x + 12}
              y={padTop - 8}
              className="fill-emerald-600 text-[10px] font-medium"
            >
              Forecast →
            </text>
          </g>
        )}

        {actualPoints.length > 1 && (
          <polyline
            fill="none"
            stroke="#2563eb"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={toPolyline(actualPoints)}
          />
        )}

        {forecastPoints.length > 1 && (
          <polyline
            fill="none"
            stroke="#16a34a"
            strokeWidth="2.2"
            strokeDasharray="5 5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={toPolyline(forecastPoints)}
          />
        )}

        {points.map((p) => (
          <g key={p.month}>
            <circle
              cx={p.x}
              cy={p.y}
              r="3"
              fill={p.forecast ? '#16a34a' : '#2563eb'}
            />
            <text
              x={p.x}
              y={height - 10}
              textAnchor="middle"
              className="fill-slate-400 text-[10px]"
            >
              {p.month}
            </text>
          </g>
        ))}
      </svg>

      <div className="flex items-center justify-between mt-1 px-2 text-xs">
        <div className="flex items-center gap-6">
          <span className="flex items-center gap-1.5 font-medium text-blue-600">
            <span className="w-3 h-0.5 bg-blue-600 inline-block rounded" />
            Actual demand
          </span>
          <span className="flex items-center gap-1.5 font-medium text-emerald-600">
            <span className="w-3 h-0.5 border-t-2 border-dashed border-emerald-600 inline-block" />
            Forecast demand
          </span>
        </div>
        <span className="text-[11px] text-slate-400">Month</span>
      </div>
    </div>
  )
}

// ============================================================================
// ZONE 3 COMPONENT: STOCK STATUS DONUT CHART
// ============================================================================
function StockDonutChart({ healthy, lowStock, outOfStock, total }) {
  const radius = 52
  const circumference = 2 * Math.PI * radius

  const healthyLen = (healthy / total) * circumference
  const lowLen = (lowStock / total) * circumference
  const outLen = (outOfStock / total) * circumference

  return (
    <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
      <svg viewBox="0 0 140 140" className="w-36 h-36 -rotate-90">
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="#f1f5f9"
          strokeWidth="16"
        />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="#10b981"
          strokeWidth="16"
          strokeDasharray={`${healthyLen} ${circumference}`}
          strokeDashoffset={0}
        />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="16"
          strokeDasharray={`${lowLen} ${circumference}`}
          strokeDashoffset={-healthyLen}
        />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="#ef4444"
          strokeWidth="16"
          strokeDasharray={`${outLen} ${circumference}`}
          strokeDashoffset={-(healthyLen + lowLen)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xl font-extrabold text-slate-900 leading-none">{total}</span>
        <span className="text-[11px] text-slate-500 mt-1">products</span>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const [selectedSku, setSelectedSku] = useState('SKU-1002')
  const [dateRange, setDateRange] = useState('May–Dec 2026')
  const [statusFilter, setStatusFilter] = useState('All')

  const stats = useMemo(() => {
    const totalSkus = INVENTORY_ITEMS.length
    const healthyCount = INVENTORY_ITEMS.filter((i) => i.status === 'Healthy').length
    const lowStockCount = INVENTORY_ITEMS.filter((i) => i.status === 'Low stock').length
    const outOfStockCount = INVENTORY_ITEMS.filter((i) => i.status === 'Out of stock').length
    const needsReview = INVENTORY_ITEMS.filter((i) => i.status !== 'Healthy')

    return {
      totalValue: 'LKR 455,150',
      totalSkus,
      healthyCount,
      lowStockCount,
      outOfStockCount,
      needsReview,
    }
  }, [])

  const activeChartSeries = useMemo(() => {
    const raw = DEMAND_SERIES_BY_SKU[selectedSku] || DEFAULT_SERIES
    if (dateRange === 'May–Oct 2026') return raw.filter((d) => !d.forecast)
    if (dateRange === 'Oct–Dec 2026') return raw.filter((d) => d.month === 'Oct' || d.forecast)
    return raw
  }, [selectedSku, dateRange])

  const getStatusTextStyle = (status) => {
    if (status === 'Out of stock') return 'text-red-500 font-semibold'
    if (status === 'Low stock') return 'text-amber-600 font-semibold'
    return 'text-emerald-600 font-semibold'
  }

  const handleExportReport = () => {
    const rows = [
      ['Section', 'ID / SKU', 'Name / Supplier', 'Metric / Value', 'Status'],
      ['KPI', 'INV-VAL', 'Total Inventory Value', stats.totalValue, 'Active'],
      ['KPI', 'SKU-CNT', 'Active Products (SKUs)', String(stats.totalSkus), 'Active'],
      ...stats.needsReview.map((item) => [
        'Needs Review',
        item.sku,
        item.product,
        `${item.available} / ${item.safetyStock} units`,
        item.status,
      ]),
      ...OPEN_PURCHASE_ORDERS.map((po) => [
        'Open PO',
        po.id,
        po.supplier,
        `LKR ${po.value.toLocaleString()}`,
        po.status,
      ]),
    ]

    const csv = rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'intellistock-dashboard-report.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="w-full">
      {/* ==================================================================== */}
      {/* ZONE 1: HEADER, EXPORT REPORT BUTTON & 4 SUMMARY KPI CARDS           */}
      {/* ==================================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            SATURDAY, 17 OCTOBER 2026
          </p>
          <h1 className="text-3xl font-extrabold text-[#0f172a] mt-0.5">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Inventory, demand and procurement at a glance
          </p>
        </div>

        <button
          onClick={handleExportReport}
          className="self-start sm:self-auto bg-[#2563eb] hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors shadow-sm cursor-pointer"
        >
          Export report
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total inventory value</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-2">{stats.totalValue}</h3>
          <p className="text-xs text-slate-400 mt-2">Available quantity × unit cost</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Active products (SKUs)</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-2">{stats.totalSkus}</h3>
          <p className="text-xs text-slate-400 mt-2">Distinct products across warehouse</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Products needing review</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-2">{stats.needsReview.length}</h3>
          <p className="text-xs text-slate-400 mt-2">
            {stats.lowStockCount} low stock · {stats.outOfStockCount} out of stock
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Open purchase orders</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-2">{OPEN_PURCHASE_ORDERS.length}</h3>
          <p className="text-xs text-slate-400 mt-2">Awaiting response or in transit</p>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* ZONE 2 & ZONE 3: DEMAND OVERVIEW & STOCK STATUS BY PRODUCT (SKU)     */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        {/* ZONE 2: DEMAND OVERVIEW CARD */}
        <div className="lg:col-span-7 bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Demand overview</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Monthly quantity for one selected product · units
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 mb-4">
              <select
                value={selectedSku}
                onChange={(e) => setSelectedSku(e.target.value)}
                aria-label="Select product for demand overview"
                className="w-full px-3.5 py-2 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                {INVENTORY_ITEMS.map((item) => (
                  <option key={item.sku} value={item.sku}>
                    {item.product} ({item.sku})
                  </option>
                ))}
              </select>

              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                aria-label="Select demand date range"
                className="w-full px-3.5 py-2 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="May–Dec 2026">May–Dec 2026</option>
                <option value="May–Oct 2026">May–Oct 2026 (Actual)</option>
                <option value="Oct–Dec 2026">Oct–Dec 2026 (Forecast)</option>
              </select>
            </div>
          </div>

          <DemandOverviewChart data={activeChartSeries} />
        </div>

        {/* ZONE 3: STOCK STATUS BY PRODUCT (SKU) CARD */}
        <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Stock status by product (SKU)</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Across all inventory · counts are distinct products.
            </p>

            <div className="flex items-center justify-between gap-4 my-6">
              <StockDonutChart
                healthy={stats.healthyCount}
                lowStock={stats.lowStockCount}
                outOfStock={stats.outOfStockCount}
                total={stats.totalSkus}
              />

              <div className="flex-1 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-blue-600">
                    {stats.healthyCount} products
                  </span>
                  <button
                    type="button"
                    onClick={() => setStatusFilter(statusFilter === 'Healthy' ? 'All' : 'Healthy')}
                    className={`px-3 py-1 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                      statusFilter === 'Healthy'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : 'bg-white border-gray-200 text-slate-700 hover:bg-gray-50'
                    }`}
                  >
                    Healthy
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-blue-600">
                    {stats.lowStockCount} products
                  </span>
                  <button
                    type="button"
                    onClick={() => setStatusFilter(statusFilter === 'Low stock' ? 'All' : 'Low stock')}
                    className={`px-3 py-1 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                      statusFilter === 'Low stock'
                        ? 'bg-amber-50 border-amber-300 text-amber-700'
                        : 'bg-white border-gray-200 text-slate-700 hover:bg-gray-50'
                    }`}
                  >
                    Low stock
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-blue-600">
                    {stats.outOfStockCount} product
                  </span>
                  <button
                    type="button"
                    onClick={() => setStatusFilter(statusFilter === 'Out of stock' ? 'All' : 'Out of stock')}
                    className={`px-3 py-1 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                      statusFilter === 'Out of stock'
                        ? 'bg-red-50 border-red-300 text-red-700'
                        : 'bg-white border-gray-200 text-slate-700 hover:bg-gray-50'
                    }`}
                  >
                    Out of stock
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-1 text-[11px] text-slate-400 mb-5">
              <p>Healthy: available &gt; safety stock</p>
              <p>Low stock: 0 &lt; available ≤ safety stock</p>
              <p>Out of stock: available = 0</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/inventory')}
            className="w-full py-2.5 px-4 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-blue-600 transition-colors cursor-pointer"
          >
            View all inventory
          </button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* ZONE 4: PRODUCTS NEEDING ATTENTION TABLE                             */}
      {/* ==================================================================== */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm mb-6 overflow-hidden">
        <div className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Products needing attention</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {stats.needsReview.length} products · quantities and statuses match the inventory summary
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/inventory?filter=needs-review')}
            className="self-start sm:self-auto px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-blue-600 transition-colors cursor-pointer"
          >
            Review {stats.needsReview.length} products
          </button>
        </div>

        <div className="px-6 pb-6 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-y border-gray-100">
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Available Units</th>
                <th className="py-3 px-4">Safety Stock</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="text-xs divide-y divide-gray-100">
              {stats.needsReview.map((item) => (
                <tr key={item.sku} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-slate-700">{item.sku}</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">{item.product}</td>
                  <td className="py-3.5 px-4 text-slate-500">{item.category}</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">{item.available}</td>
                  <td className="py-3.5 px-4 text-slate-500">{item.safetyStock}</td>
                  <td className={`py-3.5 px-4 ${getStatusTextStyle(item.status)}`}>
                    {item.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* ZONE 5: OPEN PURCHASE ORDERS & PENDING RETAIL REQUESTS               */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-7 bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h3 className="text-base font-bold text-slate-900">Open purchase orders</h3>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">
            {OPEN_PURCHASE_ORDERS.length} open orders · awaiting response or in transit
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-y border-gray-100">
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4">Value (LKR)</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="text-xs divide-y divide-gray-100">
                {OPEN_PURCHASE_ORDERS.map((po) => (
                  <tr key={po.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-slate-700">{po.id}</td>
                    <td className="py-3.5 px-4 text-slate-600">{po.supplier}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700">
                      {po.value.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{po.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Pending retail requests</h3>
            <p className="text-xs text-slate-400 mt-0.5 mb-4">Awaiting manager action</p>

            <div className="divide-y divide-gray-100">
              {PENDING_REQUESTS.map((req) => (
                <div key={req.id} className="py-3 text-xs font-semibold text-slate-700">
                  {req.product} · {req.units} units
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/requests')}
            className="w-full mt-5 py-2.5 px-4 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-blue-600 transition-colors cursor-pointer"
          >
            View requests →
          </button>
        </div>
      </div>
    </div>
  )
}