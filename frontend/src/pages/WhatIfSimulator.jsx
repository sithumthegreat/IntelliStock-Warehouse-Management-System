import { useMemo, useState } from 'react'

/*
WHAT-IF SIMULATOR PAGE
Owner: dahami dias (Index: 245022A)
Purpose: This component allows warehouse managers to simulate demand surges, lead-time
delays, and safety-stock adjustments to evaluate stockout risks and reorder impacts.
*/

// Demo data. Replace with API data when integration is ready.
const PRODUCTS = [
  { id: 1, name: 'Premium Arabica Coffee', dailyDemand: 30, leadTime: 5, stock: 1280, deviation: 8 },
  { id: 2, name: 'Organic Green Tea', dailyDemand: 20, leadTime: 5, stock: 185, deviation: 6 },
  { id: 3, name: 'Wholegrain Crackers', dailyDemand: 15, leadTime: 6, stock: 740, deviation: 5 },
  { id: 4, name: 'Almond Milk 1L', dailyDemand: 18, leadTime: 4, stock: 92, deviation: 5 },
  { id: 5, name: 'Dark Chocolate 70%', dailyDemand: 10, leadTime: 5, stock: 360, deviation: 3 },
  { id: 6, name: 'Oat Cookies', dailyDemand: 12, leadTime: 6, stock: 214, deviation: 4 },
  { id: 7, name: 'Sparkling Water', dailyDemand: 25, leadTime: 4, stock: 980, deviation: 7 },
]

const PERIODS = {
  Daily: 1,
  Weekly: 7,
  Monthly: 30,
  Quarterly: 90,
  Yearly: 365,
}

const SERVICE_FACTORS = {
  90: 1.282,
  95: 1.645,
  99: 2.326,
}

const DEFAULTS = {
  product: 'all',
  period: 'Monthly',
  demandChange: 36,
  leadTimeChange: 2,
  serviceLevel: 95,
}

const numberFormat = new Intl.NumberFormat('en-US')

function calculateProduct(product, demandChange, leadTimeChange, serviceLevel) {
  const demandFactor = 1 + demandChange / 100
  const dailyDemand = product.dailyDemand * demandFactor
  const dailyDeviation = product.deviation * demandFactor

  // Lead time cannot be less than one day in this demo model.
  const leadTime = Math.max(1, product.leadTime + leadTimeChange)

  const z = SERVICE_FACTORS[serviceLevel]

  // Assumes independent daily demand variation and fixed lead time.
  const safetyStock = Math.ceil(
    z * dailyDeviation * Math.sqrt(leadTime)
  )

  const reorderPoint = Math.ceil(
    dailyDemand * leadTime + safetyStock
  )

  const needsReorder = product.stock <= reorderPoint

  return {
    ...product,
    dailyDemand,
    leadTime,
    safetyStock,
    reorderPoint,
    needsReorder,
  }
}

function calculateScenario(products, demandChange, leadTimeChange, serviceLevel, period) {
  const rows = products.map((product) =>
    calculateProduct(
      product,
      demandChange,
      leadTimeChange,
      serviceLevel
    )
  )

  const periodDays = PERIODS[period]

  const expectedDemand = rows.reduce(
    (total, product) => total + product.dailyDemand * periodDays,
    0
  )

  const safetyStock = rows.reduce(
    (total, product) => total + product.safetyStock,
    0
  )

  const reorderCount = rows.filter(
    (product) => product.needsReorder
  ).length

  return {
    rows,
    expectedDemand,
    safetyStock,
    reorderCount,
  }
}

function downloadCSV(filename, rows) {
  const csv = rows
    .map((row) =>
      row
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(',')
    )
    .join('\r\n')

  const blob = new Blob(['\uFEFF', csv], {
    type: 'text/csv;charset=utf-8;',
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()

  URL.revokeObjectURL(url)
}

export default function WhatIfSimulator() {
  const [selectedProduct, setSelectedProduct] = useState(DEFAULTS.product)
  const [period, setPeriod] = useState(DEFAULTS.period)
  const [demandChange, setDemandChange] = useState(DEFAULTS.demandChange)
  const [leadTimeChange, setLeadTimeChange] = useState(DEFAULTS.leadTimeChange)
  const [serviceLevel, setServiceLevel] = useState(DEFAULTS.serviceLevel)

  const selectedProducts = useMemo(() => {
    if (selectedProduct === 'all') return PRODUCTS

    return PRODUCTS.filter(
      (product) => product.id === Number(selectedProduct)
    )
  }, [selectedProduct])

  const baseline = useMemo(
    () => calculateScenario(selectedProducts, 0, 0, 95, period),
    [selectedProducts, period]
  )

  const scenario = useMemo(
    () =>
      calculateScenario(
        selectedProducts,
        demandChange,
        leadTimeChange,
        serviceLevel,
        period
      ),
    [selectedProducts, demandChange, leadTimeChange, serviceLevel, period]
  )

  const demandDifference =
    scenario.expectedDemand - baseline.expectedDemand

  const safetyStockDifference =
    scenario.safetyStock - baseline.safetyStock

  const reorderDifference =
    scenario.reorderCount - baseline.reorderCount

  function resetScenario() {
    setSelectedProduct(DEFAULTS.product)
    setPeriod(DEFAULTS.period)
    setDemandChange(DEFAULTS.demandChange)
    setLeadTimeChange(DEFAULTS.leadTimeChange)
    setServiceLevel(DEFAULTS.serviceLevel)
  }

  function exportResults() {
    const rows = [
      ['IntelliStock What-If Scenario Report'],
      ['Simulation period', period],
      ['Period days', PERIODS[period]],
      ['Product selection', selectedProduct === 'all' ? 'All products' : selectedProducts[0].name],
      ['Demand change (%)', demandChange],
      ['Supplier lead-time change (days)', leadTimeChange],
      ['Target service level (%)', serviceLevel],
      [],
      ['Metric', 'Baseline', 'Scenario'],
      ['Expected period demand', Math.round(baseline.expectedDemand), Math.round(scenario.expectedDemand)],
      ['Safety stock', baseline.safetyStock, scenario.safetyStock],
      ['Products needing reorder', baseline.reorderCount, scenario.reorderCount],
      [],
      ['Product', 'Available stock', 'Safety stock', 'Reorder point', 'Action'],
      ...scenario.rows.map((product) => [
        product.name,
        product.stock,
        product.safetyStock,
        product.reorderPoint,
        product.needsReorder ? 'Review reorder' : 'No reorder needed',
      ]),
    ]

    downloadCSV(
      `intellistock-what-if-${period.toLowerCase()}.csv`,
      rows
    )
  }

  const formatSigned = (value, suffix = '') =>
    `${value > 0 ? '+' : ''}${value}${suffix}`

  const formatDifference = (value, unit) =>
    `${value >= 0 ? '+' : ''}${numberFormat.format(Math.round(value))} ${unit}`

  return (
    <div className="w-full space-y-7 text-[#172b4d]">

      {/* PAGE HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0f172a]">
            What-If Scenario Simulator
          </h1>

          <p className="text-sm text-slate-500 mt-1">
            Explore how demand, lead time and service level affect your inventory decisions.
          </p>
        </div>

        <button
          type="button"
          onClick={exportResults}
          className="bg-[#1677ff] hover:bg-[#0958d9] text-white px-4 py-2 rounded-lg text-xs font-semibold transition-colors shadow-sm cursor-pointer"
        >
          Export results
        </button>
      </div>

      {/* SCENARIO CONFIGURATION */}
      <section className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-7 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Configure Your Scenario
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose products and adjust the conditions you want to test.
            </p>
          </div>

          <button
            type="button"
            onClick={resetScenario}
            className="self-start sm:self-auto border border-gray-200 rounded-lg px-3.5 py-2 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-600 transition-colors cursor-pointer"
          >
            Reset scenario
          </button>
        </div>

        {/* ROW 1: PRODUCT SCOPE & SIMULATION PERIOD */}
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 mt-6">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">
              Products
            </label>

            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1677ff] cursor-pointer"
            >
              <option value="all">
                All products · {PRODUCTS.length} SKUs
              </option>

              {PRODUCTS.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">
              Simulation period
            </label>

            <div className="inline-flex flex-wrap gap-1.5 bg-slate-50 p-1 rounded-xl border border-gray-200">
              {Object.keys(PERIODS).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPeriod(item)}
                  aria-pressed={period === item}
                  className={`py-2 px-4 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                    period === item
                      ? 'bg-[#1677ff] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            <p className="text-[11px] text-slate-400 mt-2">
              Showing expected demand over {PERIODS[period]} days.
            </p>
          </div>
        </div>

        {/* SUBTLE DIVIDER */}
        <div className="border-t border-gray-100 my-6" />

        {/* ROW 2: ADJUSTABLE PARAMETERS */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[1fr_1fr_220px] gap-8 items-start">
          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="text-xs font-semibold text-slate-700">
                Expected demand change
              </label>
              <span className="text-sm text-[#1677ff] font-bold">
                {formatSigned(demandChange, '%')}
              </span>
            </div>

            <input
              type="range"
              min="-50"
              max="100"
              step="1"
              value={demandChange}
              onChange={(e) => setDemandChange(Number(e.target.value))}
              className="w-full accent-[#1677ff] cursor-pointer"
              aria-label="Expected demand change"
            />

            <div className="flex justify-between text-[11px] text-slate-400 mt-1.5">
              <span>-50%</span>
              <span>+100%</span>
            </div>

            <p className="text-xs text-slate-500 mt-2.5">
              {Math.abs(demandChange)}% {demandChange < 0 ? 'less' : 'more'} demand than current levels.
            </p>
          </div>

          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="text-xs font-semibold text-slate-700">
                Supplier lead-time change
              </label>
              <span className="text-sm text-[#1677ff] font-bold">
                {formatSigned(leadTimeChange)} days
              </span>
            </div>

            <input
              type="range"
              min="-5"
              max="10"
              step="1"
              value={leadTimeChange}
              onChange={(e) => setLeadTimeChange(Number(e.target.value))}
              className="w-full accent-[#1677ff] cursor-pointer"
              aria-label="Supplier lead-time change"
            />

            <div className="flex justify-between text-[11px] text-slate-400 mt-1.5">
              <span>-5 days</span>
              <span>+10 days</span>
            </div>

            <p className="text-xs text-slate-500 mt-2.5">
              Applied to each product's current supplier lead time.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-3">
              Target service level
            </label>

            <select
              value={serviceLevel}
              onChange={(e) => setServiceLevel(Number(e.target.value))}
              className="border border-gray-200 rounded-lg px-3.5 py-2.5 bg-white w-full text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1677ff] cursor-pointer"
            >
              <option value={90}>90%</option>
              <option value={95}>95%</option>
              <option value={99}>99%</option>
            </select>

            <p className="text-[11px] text-slate-400 mt-2.5">
              Higher percentages increase buffer stock.
            </p>
          </div>
        </div>
      </section>

      {/* SCENARIO RESULTS */}
      <section className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-7 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">What Would Happen?</h2>

        <p className="text-xs text-slate-500 mt-1">
          {selectedProduct === 'all'
            ? `All ${PRODUCTS.length} products`
            : selectedProducts[0].name}
          {' · '}{period}
          {' · '}Demand {formatSigned(demandChange, '%')}
          {' · '}Delivery {formatSigned(leadTimeChange)} days
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">

          {/* DEMAND */}
          <div className="rounded-xl bg-[#f8fafc] border border-slate-100 p-5">
            <p className="text-xs font-medium text-slate-500">
              Expected {period.toLowerCase()} demand
            </p>

            <h3 className="text-2xl font-extrabold text-slate-900 mt-2">
              {numberFormat.format(Math.round(scenario.expectedDemand))} units
            </h3>

            <p className="text-xs text-slate-500 mt-2">
              {formatDifference(demandDifference, 'units')} versus current demand
            </p>
          </div>

          {/* SAFETY STOCK */}
          <div className="rounded-xl bg-[#f8fafc] border border-slate-100 p-5">
            <p className="text-xs font-medium text-slate-500">
              Recommended safety stock
            </p>

            <h3 className="text-2xl font-extrabold text-slate-900 mt-2">
              {numberFormat.format(scenario.safetyStock)} units
            </h3>

            <p className="text-xs text-slate-500 mt-2">
              {formatDifference(safetyStockDifference, 'units')} versus baseline
            </p>
          </div>

          {/* REORDER COUNT */}
          <div className="rounded-xl bg-[#f8fafc] border border-slate-100 p-5">
            <p className="text-xs font-medium text-slate-500">
              Products to reorder
            </p>

            <h3 className="text-2xl font-extrabold text-slate-900 mt-2">
              {scenario.reorderCount} {scenario.reorderCount === 1 ? 'product' : 'products'}
            </h3>

            <p className="text-xs text-slate-500 mt-2">
              {reorderDifference === 0
                ? 'Same as current settings'
                : `${formatSigned(reorderDifference)} versus baseline`}
            </p>
          </div>
        </div>
      </section>

      {/* PRODUCT RECOMMENDATIONS */}
      <section className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-7 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Product Recommendations</h2>

        <p className="text-xs text-slate-500 mt-1">
          The reorder point is the stock level that triggers a new order.
        </p>

        <div className="overflow-x-auto mt-6">
          <table className="w-full text-left text-xs border-collapse min-w-[650px]">
            <thead className="bg-[#f8fafc] text-slate-500 uppercase text-[10px] border-b border-gray-100">
              <tr>
                <th className="px-4 py-3.5">Product</th>
                <th className="px-4 py-3.5">Available now</th>
                <th className="px-4 py-3.5">Reorder at</th>
                <th className="px-4 py-3.5">Suggested action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {scenario.rows.map((product) => (
                <tr
                  key={product.id}
                  className="bg-white hover:bg-slate-50/70 transition-colors"
                >
                  <td className="px-4 py-4 font-semibold text-slate-800">
                    {product.name}
                  </td>

                  <td className="px-4 py-4 text-slate-600">
                    {numberFormat.format(product.stock)} units
                  </td>

                  <td className="px-4 py-4 text-slate-600">
                    {numberFormat.format(product.reorderPoint)} units
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                        product.needsReorder
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {product.needsReorder
                        ? 'Review reorder'
                        : 'No reorder needed'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* REPLENISHMENT SUMMARY */}
      <div className="bg-[#e8f1ff] text-[#1677ff] text-xs font-medium px-5 py-4 rounded-xl">
        {scenario.reorderCount} of {scenario.rows.length}{' '}
        {scenario.rows.length === 1 ? 'product' : 'products'}{' '}
        {scenario.reorderCount === 1 ? 'needs' : 'need'} replenishment review
        under this scenario.
      </div>
    </div>
  )
}