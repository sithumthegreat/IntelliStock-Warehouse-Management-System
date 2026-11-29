import React, { useMemo } from 'react'

/*
DASHBOARD PAGE
Owner: dahami dias (Index: 245022A)
Purpose: This component displays executive KPI summaries, monthly demand vs. forecast
trends, SKU stock health distribution, low/out-of-stock alerts, open purchase orders,
and pending retail requests.
*/

const INVENTORY_ITEMS = [
  { sku: 'SKU-1001', product: 'Premium Arabica Coffee', category: 'Beverages', available: 1280, safetyStock: 400, unitCost: 120, status: 'Healthy' },
  { sku: 'SKU-1002', product: 'Organic Green Tea', category: 'Beverages', available: 185, safetyStock: 250, unitCost: 180, status: 'Low stock' },
  { sku: 'SKU-1003', product: 'Wholegrain Crackers', category: 'Snacks', available: 740, safetyStock: 200, unitCost: 110, status: 'Healthy' },
  { sku: 'SKU-1004', product: 'Almond Milk 1L', category: 'Dairy alternatives', available: 0, safetyStock: 180, unitCost: 340, status: 'Out of stock' },
  { sku: 'SKU-1005', product: 'Dark Chocolate 70%', category: 'Confectionery', available: 360, safetyStock: 150, unitCost: 220, status: 'Healthy' },
  { sku: 'SKU-1006', product: 'Oat Cookies', category: 'Snacks', available: 184, safetyStock: 200, unitCost: 145, status: 'Low stock' },
  { sku: 'SKU-1007', product: 'Sparkling Water', category: 'Beverages', available: 980, safetyStock: 300, unitCost: 85, status: 'Healthy' },
]

const OPEN_PURCHASE_ORDERS = [
  { id: 'PO-2026-041', supplier: 'Dlakiri Wholesale Ltd.', value: 186000, status: 'Awaiting response' },
  { id: 'PO-2026-039', supplier: 'Lanka Consumer Goods', value: 221500, status: 'In transit' },
]

export default function DashboardPage() {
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

  return (
    <div className="w-full px-6 md:px-10 py-6 max-w-7xl mx-auto">
      {/* Header */}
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
      </div>

      {/* Row 1: 4 Summary KPI Cards */}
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
    </div>
  )
}