import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  fetchAnalyticsOverview,
  fetchProducts,
  fetchPurchaseOrders,
  fetchStockRequests,
} from '../api/DashboardApi';

/*
DASHBOARD PAGE
Owner: Dahami Dias (Index: 245022A)
Purpose: Displays executive KPI summaries, monthly demand vs. forecast trends,
SKU stock health distribution, low/out-of-stock alerts, open purchase orders,
and pending retail requests connected to live Spring Boot APIs.
*/

// ============================================================================
// ZONE 2 COMPONENT: DEMAND OVERVIEW SVG CHART
// ============================================================================
function formatAxisTick(tick) {
  if (tick >= 1_000_000) return `${(tick / 1_000_000).toFixed(1)}M`;
  if (tick >= 1_000) return `${Math.round(tick / 1_000)}k`;
  return String(tick);
}

function DemandOverviewChart({ data }) {
  const width = 560;
  const height = 220;
  const padLeft = 44;
  const padRight = 22;
  const padTop = 26;
  const padBottom = 32;

  const maxData = Math.max(100, ...data.map((d) => Number(d.value) || 0));
  const maxVal = Math.ceil(maxData / 100) * 100;
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxVal * t));
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const getX = (idx) =>
    data.length === 1 ? padLeft + chartW / 2 : padLeft + (idx / (data.length - 1)) * chartW;
  const getY = (val) => padTop + chartH - (Math.min(Number(val) || 0, maxVal) / maxVal) * chartH;

  const points = data.map((d, idx) => ({ ...d, x: getX(idx), y: getY(d.value), idx }));
  const actualPoints = points.filter((p) => !p.forecast);
  const lastActual = actualPoints[actualPoints.length - 1];
  const forecastPoints = lastActual
    ? [lastActual, ...points.filter((p) => p.forecast)]
    : points.filter((p) => p.forecast);

  const toPolyline = (pts) => pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56 overflow-visible">
        {/* Horizontal grid lines and Y-axis ticks */}
        {yTicks.map((tick) => {
          const y = getY(tick);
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
                {formatAxisTick(tick)}
              </text>
            </g>
          );
        })}

        {/* Vertical divider line separating Actual and Forecast series */}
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
              Forecast
            </text>
          </g>
        )}

        {/* Solid blue line for Actual values */}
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

        {/* Dashed green line for Forecast values */}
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

        {/* Data point dots and X-axis month labels */}
        {points.map((p, i) => (
          <g key={`${p.month}-${i}`}>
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

      {/* Chart Legend */}
      <div className="flex items-center justify-between mt-1 px-2 text-xs">
        <div className="flex items-center gap-6">
          <span className="flex items-center gap-1.5 font-medium text-blue-600">
            <span className="w-3 h-0.5 bg-blue-600 inline-block rounded" />
            Actual
          </span>
          <span className="flex items-center gap-1.5 font-medium text-emerald-600">
            <span className="w-3 h-0.5 border-t-2 border-dashed border-emerald-600 inline-block" />
            Forecast
          </span>
        </div>
        <span className="text-[11px] text-slate-400">Month</span>
      </div>
    </div>
  );
}

// ============================================================================
// ZONE 3 COMPONENT: STOCK STATUS DONUT CHART
// ============================================================================
function StockDonutChart({ healthy, lowStock, outOfStock, total }) {
  const safeTotal = Math.max(total, 1);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  const healthyLen = (healthy / safeTotal) * circumference;
  const lowLen = (lowStock / safeTotal) * circumference;
  const outLen = (outOfStock / safeTotal) * circumference;

  return (
    <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
      <svg viewBox="0 0 140 140" className="w-36 h-36 -rotate-90">
        {/* Background track */}
        <circle cx="70" cy="70" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="16" />
        {/* Healthy segment (Green) */}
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
        {/* Low stock segment (Amber) */}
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
        {/* Out of stock segment (Red) */}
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
      {/* Center total label */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xl font-extrabold text-slate-900 leading-none">{total}</span>
        <span className="text-[11px] text-slate-500 mt-1">products</span>
      </div>
    </div>
  );
}

// Helper to format purchase order status labels
function formatPoStatus(status, deliveryStatus) {
  if (deliveryStatus && deliveryStatus !== 'PENDING') return deliveryStatus.replaceAll('_', ' ');
  return (status || 'OPEN').replaceAll('_', ' ');
}

// ============================================================================
// MAIN DASHBOARD PAGE COMPONENT
// ============================================================================
export default function DashboardPage() {
  const navigate = useNavigate();

  // State for loading indicator and live backend data
  const [isLoading, setIsLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [products, setProducts] = useState([]);
  const [openPOs, setOpenPOs] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);

  // Filter state for Zone 2 trend chart
  const [dateRange, setDateRange] = useState('All');

  // Fetch all 4 Dashboard API endpoints in parallel on mount
  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setIsLoading(true);
      const [analyticsRes, posRes, reqsRes, productsRes] = await Promise.allSettled([
        fetchAnalyticsOverview(),
        fetchPurchaseOrders(),
        fetchStockRequests(),
        fetchProducts(),
      ]);

      if (!active) return;

      // 1. Analytics overview (KPIs, trends, stock counts)
      if (analyticsRes.status === 'fulfilled' && analyticsRes.value) {
        setAnalytics(analyticsRes.value);
      }

      // 2. Inventory products list (/api/inventory/products)
      if (productsRes.status === 'fulfilled' && Array.isArray(productsRes.value)) {
        setProducts(productsRes.value);
      }

      // 3. Open purchase orders (exclude CLOSED, REJECTED, CANCELLED)
      if (posRes.status === 'fulfilled' && Array.isArray(posRes.value)) {
        const mappedPOs = posRes.value
          .filter((po) => {
            const st = String(po.status || '').toUpperCase();
            return st !== 'CLOSED' && st !== 'REJECTED' && st !== 'CANCELLED';
          })
          .map((po) => ({
            id: po.poId,
            supplier: po.supplier?.supplierName || po.supplier?.name || 'Supplier',
            value: Number(po.totalAmount) || 0,
            status: formatPoStatus(po.status, po.deliveryStatus),
          }));
        setOpenPOs(mappedPOs);
      }

      // 4. Pending retail stock requests
      if (reqsRes.status === 'fulfilled' && Array.isArray(reqsRes.value)) {
        const mappedReqs = reqsRes.value
          .filter((r) => String(r.status || '').toUpperCase() === 'PENDING')
          .map((r) => {
            const firstItem = r.items?.[0];
            const itemCount = r.items?.length || 0;
            const summary = firstItem
              ? `${firstItem.productName || firstItem.productId || 'Item'}${
                  itemCount > 1 ? ` +${itemCount - 1} more` : ''
                } · ${firstItem.requestedQuantity ?? firstItem.quantity ?? ''} units`
              : `${r.requesterName || 'Retail request'} (${r.requestId})`;
            return {
              id: r.requestId,
              requesterName: r.requesterName,
              summary,
              status: r.status,
            };
          });
        setPendingRequests(mappedReqs);
      }

      setIsLoading(false);
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  // Derive chart series from live AnalyticsOverviewDto trends
  const activeChartSeries = useMemo(() => {
    const series = analytics?.trends?.length
      ? analytics.trends.map((t) => ({
          month: `${t.month}`,
          value: Math.round(Number(t.inventory) || 0),
          forecast: String(t.type || '').toLowerCase() !== 'actual',
        }))
      : [];

    if (dateRange === 'Actual') return series.filter((d) => !d.forecast);
    if (dateRange === 'Forecast') return series.filter((d) => d.forecast);
    return series;
  }, [analytics, dateRange]);

  // KPI & Stock Health calculations (with fallback to /api/inventory/products)
  const stats = useMemo(() => {
    const lowStockCount = Number(analytics?.lowStockCount) || 0;
    const outOfStockCount = Number(analytics?.outOfStockCount) || 0;

    // FIX: Fallback threshold when /api/inventory/products does not return safetyStock/status
    const LOW_STOCK_THRESHOLD = 50;

    const rawAttention =
      Array.isArray(analytics?.attentionItems) && analytics.attentionItems.length > 0
        ? analytics.attentionItems.map((item) => ({
            sku: item.productId || item.sku,
            product: item.productName || item.name,
            category: item.category,
            available: item.availableStock,
            safetyStock: item.safetyStock ?? LOW_STOCK_THRESHOLD,
            status: item.status,
          }))
        : products
            .filter((p) => {
              const avail = Number(p.availableStock ?? p.currentStock ?? 0);
              return avail <= LOW_STOCK_THRESHOLD;
            })
            .map((p) => {
              const avail = Number(p.availableStock ?? p.currentStock ?? 0);
              const isOut = avail <= 0;
              return {
                sku: p.sku || p.inventoryId,
                product: p.name || 'Product',
                category: p.category || '—',
                available: avail,
                safetyStock: LOW_STOCK_THRESHOLD,
                status: isOut ? 'Out of stock' : 'Low stock',
              };
            });

    // Keep the bold KPI count aligned with lowStockCount + outOfStockCount
    const totalNeedsReview = Math.max(rawAttention.length, lowStockCount + outOfStockCount);

    // Count distinct products (avoids double-counting SKUs across multiple warehouses)
    const distinctProductCount = new Set(
      products
        .map((p) => p.productId || p.sku || p.inventoryId)
        .filter(Boolean)
    ).size;

    const totalSkus = Math.max(
      Number(analytics?.totalProductCount) || 0,
      distinctProductCount,
      lowStockCount + outOfStockCount
    );
    const healthyCount = Math.max(0, totalSkus - lowStockCount - outOfStockCount);

    return {
      primaryKpiLabel: 'Inventory carrying cost',
      primaryKpiValue: `LKR ${Math.round(Number(analytics?.carryingCost) || 0).toLocaleString()}`,
      primaryKpiSub: `Turnover: ${Number(analytics?.turnover || 0).toFixed(2)}× · Accuracy: ${Number(
        analytics?.forecastAccuracy || 0
      ).toFixed(1)}%`,
      totalSkus,
      healthyCount,
      lowStockCount,
      outOfStockCount,
      totalNeedsReview,
      needsReview: rawAttention,
    };
  }, [analytics, products]);

  // Style helper for status column text
  const getStatusTextStyle = (status) => {
    if (status === 'Out of stock') return 'text-red-500 font-semibold';
    if (status === 'Low stock') return 'text-amber-600 font-semibold';
    return 'text-emerald-600 font-semibold';
  };

  // Export dashboard snapshot as CSV report
  const handleExportReport = () => {
    const rows = [
      ['Section', 'ID / SKU', 'Name / Supplier', 'Metric / Value', 'Status'],
      ['KPI', 'PRIMARY', stats.primaryKpiLabel, stats.primaryKpiValue, 'Active'],
      ['KPI', 'SKU-CNT', 'Total Products (SKUs)', String(stats.totalSkus), 'Active'],
      ['KPI', 'LOW-STK', 'Products Needing Review', String(stats.totalNeedsReview), 'Active'],
      ...stats.needsReview.map((item) => [
        'Needs Review',
        item.sku,
        item.product,
        `${item.available} / ${item.safetyStock}`,
        item.status,
      ]),
      ...openPOs.map((po) => [
        'Open PO',
        po.id,
        po.supplier,
        `LKR ${po.value.toLocaleString()}`,
        po.status,
      ]),
      ...pendingRequests.map((req) => [
        'Pending Request',
        req.id,
        req.requesterName || 'Retail',
        req.summary,
        req.status,
      ]),
    ];

    const csv = rows
      .map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'intellistock-dashboard-report.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full">
      {/* ==================================================================== */}
      {/* ZONE 1: HEADER, EXPORT REPORT & 4 KPI CARDS                          */}
      {/* ==================================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0f172a]">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Inventory, demand and procurement at a glance
          </p>
        </div>

        <button
          onClick={handleExportReport}
          className="self-start sm:self-auto bg-[#2563eb] hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer"
        >
          Export report
        </button>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
        {/* Card 1: Inventory Carrying Cost */}
        <div className="bg-white p-5 rounded-xl border border-gray-200">
          <p className="text-xs font-medium text-slate-500">{stats.primaryKpiLabel}</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-2">{stats.primaryKpiValue}</h3>
          <p className="text-xs text-slate-400 mt-2">{stats.primaryKpiSub}</p>
        </div>

        {/* Card 2: Pending Retail Requests */}
        <div className="bg-white p-5 rounded-xl border border-gray-200">
          <p className="text-xs font-medium text-slate-500">Pending retail requests</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-2">{pendingRequests.length}</h3>
          <p className="text-xs text-slate-400 mt-2">Awaiting manager action</p>
        </div>

        {/* Card 3: Products Needing Review */}
        <div className="bg-white p-5 rounded-xl border border-gray-200">
          <p className="text-xs font-medium text-slate-500">Products needing review</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-2">{stats.totalNeedsReview}</h3>
          <p className="text-xs text-slate-400 mt-2">
            {stats.lowStockCount} low stock · {stats.outOfStockCount} out of stock
          </p>
        </div>

        {/* Card 4: Open Purchase Orders */}
        <div className="bg-white p-5 rounded-xl border border-gray-200">
          <p className="text-xs font-medium text-slate-500">Open purchase orders</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-2">{openPOs.length}</h3>
          <p className="text-xs text-slate-400 mt-2">Awaiting response or in transit</p>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* ZONE 2 & ZONE 3: DEMAND OVERVIEW & STOCK STATUS                      */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        {/* Zone 2: Inventory & Demand Trend Line Chart */}
        <div className="lg:col-span-7 bg-white p-6 rounded-xl border border-gray-200 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Inventory & demand trend</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Monthly actual vs. forecast series
                </p>
              </div>

              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                aria-label="Filter trend series"
                className="px-3.5 py-2 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="All">All months</option>
                <option value="Actual">Actual only</option>
                <option value="Forecast">Forecast only</option>
              </select>
            </div>
          </div>

          {activeChartSeries.length > 0 ? (
            <DemandOverviewChart data={activeChartSeries} />
          ) : (
            <div className="h-56 flex items-center justify-center text-xs text-slate-400">
              {isLoading ? 'Loading trend data...' : 'No trend data available.'}
            </div>
          )}
        </div>

        {/* Zone 3: Stock Status by Product (SKU) Donut Chart */}
        <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-gray-200 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Stock status by product (SKU)</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Across tracked inventory · counts are distinct products.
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
                    {stats.healthyCount} {stats.healthyCount === 1 ? 'product' : 'products'}
                  </span>
                  <span className="w-28 text-center py-1 rounded-md border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-700">
                    Healthy
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-blue-600">
                    {stats.lowStockCount} {stats.lowStockCount === 1 ? 'product' : 'products'}
                  </span>
                  <span className="w-28 text-center py-1 rounded-md border border-amber-200 bg-amber-50 text-xs font-semibold text-amber-700">
                    Low stock
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-blue-600">
                    {stats.outOfStockCount} {stats.outOfStockCount === 1 ? 'product' : 'products'}
                  </span>
                  <span className="w-28 text-center py-1 rounded-md border border-red-200 bg-red-50 text-xs font-semibold text-red-700">
                    Out of stock
                  </span>
                </div>
              </div>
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
      <div className="bg-white rounded-xl border border-gray-200 mb-6 overflow-hidden">
        <div className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Products needing attention</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {stats.totalNeedsReview}{' '}
              {stats.totalNeedsReview === 1 ? 'product' : 'products'} flagged for low or out-of-stock review
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/inventory')}
            className="self-start sm:self-auto px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-blue-600 transition-colors cursor-pointer"
          >
            Review {stats.totalNeedsReview}{' '}
            {stats.totalNeedsReview === 1 ? 'product' : 'products'}
          </button>
        </div>

        <div className="px-6 pb-6 overflow-x-auto">
          {stats.needsReview.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              {stats.totalNeedsReview > 0
                ? 'View inventory to inspect flagged low-stock items.'
                : 'All tracked products are healthy.'}
            </p>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-y border-gray-100">
                  <th className="py-3 px-4">SKU / Ref</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Available</th>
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
          )}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* ZONE 5: OPEN PURCHASE ORDERS & PENDING RETAIL REQUESTS               */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        {/* Open Purchase Orders Table */}
        <div className="lg:col-span-7 bg-white p-6 rounded-xl border border-gray-200 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Open purchase orders</h3>
            <p className="text-xs text-slate-400 mt-0.5 mb-4">
              {openPOs.length} open {openPOs.length === 1 ? 'order' : 'orders'} · awaiting response or in transit
            </p>

            <div className="overflow-x-auto">
              {openPOs.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No open purchase orders right now.</p>
              ) : (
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
                    {openPOs.map((po) => (
                      <tr
                        key={po.id}
                        onClick={() => navigate('/suppliers')}
                        className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                      >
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
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/suppliers')}
            className="w-full mt-5 py-2.5 px-4 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-blue-600 transition-colors cursor-pointer"
          >
            View purchase orders
          </button>
        </div>

        {/* Pending Retail Requests List */}
        <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-gray-200 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Pending retail requests</h3>
            <p className="text-xs text-slate-400 mt-0.5 mb-4">Awaiting manager action</p>

            {pendingRequests.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No pending requests right now.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {pendingRequests.map((req) => (
                  <div key={req.id} className="py-3 text-xs">
                    <p className="font-semibold text-slate-800">{req.summary}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {req.id} · {req.requesterName}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate('/requests')}
            className="w-full mt-5 py-2.5 px-4 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-blue-600 transition-colors cursor-pointer"
          >
            View requests
          </button>
        </div>
      </div>
    </div>
  );
}