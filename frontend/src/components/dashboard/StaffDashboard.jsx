import React from 'react';
import { useNavigate } from 'react-router-dom';
import StatusDonutChart from './StatusDonutChart';

export default function StaffDashboard({ stats, openPOs, pendingRequests }) {
  const navigate = useNavigate();

  const getStatusTextStyle = (status) => {
    if (status === 'Out of stock') return 'text-red-500 font-semibold';
    if (status === 'Low stock') return 'text-amber-600 font-semibold';
    return 'text-emerald-600 font-semibold';
  };

  const stockSegments = [
    { label: 'Healthy', value: stats.healthyCount, color: '#10b981' },
    { label: 'Low stock', value: stats.lowStockCount, color: '#f59e0b' },
    { label: 'Out of stock', value: stats.outOfStockCount, color: '#ef4444' },
  ];

  return (
    <div className="w-full">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold text-[#0f172a]">Dashboard</h1>
        <p className="text-sm text-slate-500 mt-1">
          Daily stock health, low-stock alerts and incoming operations
        </p>
      </div>

      {/* 3 Operational KPI Cards (no financials) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-6">
        <div className="bg-white p-5 rounded-xl border border-gray-200">
          <p className="text-xs font-medium text-slate-500">Pending retail requests</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-2">{pendingRequests.length}</h3>
          <p className="text-xs text-slate-400 mt-2">Ready for review</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200">
          <p className="text-xs font-medium text-slate-500">Products needing review</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-2">{stats.totalNeedsReview}</h3>
          <p className="text-xs text-slate-400 mt-2">
            {stats.lowStockCount} low stock · {stats.outOfStockCount} out of stock
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200">
          <p className="text-xs font-medium text-slate-500">Open purchase orders</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-2">{openPOs.length}</h3>
          <p className="text-xs text-slate-400 mt-2">Incoming deliveries</p>
        </div>
      </div>

      {/* Stock Donut & Pending Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-6 bg-white p-6 rounded-xl border border-gray-200 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Stock status by product (SKU)</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Across tracked inventory · counts are distinct products.
            </p>

            <div className="flex items-center justify-between gap-4 my-6">
              <StatusDonutChart
                segments={stockSegments}
                total={stats.totalSkus}
                centerLabel="products"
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

        <div className="lg:col-span-6 bg-white p-6 rounded-xl border border-gray-200 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Pending retail requests</h3>
            <p className="text-xs text-slate-400 mt-0.5 mb-4">Awaiting fulfillment or review</p>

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

      {/* Products Needing Attention */}
      <div className="bg-white rounded-xl border border-gray-200 mb-6 overflow-hidden">
        <div className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Products needing attention</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {stats.totalNeedsReview} {stats.totalNeedsReview === 1 ? 'product' : 'products'}{' '}
              flagged for low or out-of-stock review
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
            <p className="text-xs text-slate-500 py-4">All tracked products are healthy.</p>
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

      {/* Incoming Purchase Orders (No LKR values) */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 mb-6">
        <h3 className="text-base font-bold text-slate-900">Incoming purchase orders</h3>
        <p className="text-xs text-slate-400 mt-0.5 mb-4">
          {openPOs.length} open {openPOs.length === 1 ? 'order' : 'orders'} · awaiting delivery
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
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="text-xs divide-y divide-gray-100">
                {openPOs.map((po) => (
                  <tr key={po.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-slate-700">{po.id}</td>
                    <td className="py-3.5 px-4 text-slate-600">{po.supplier}</td>
                    <td className="py-3.5 px-4 text-slate-600">{po.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}