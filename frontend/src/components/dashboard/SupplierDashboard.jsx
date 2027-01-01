import React from 'react';
import { useNavigate } from 'react-router-dom';
import StatusDonutChart from './StatusDonutChart';

export default function SupplierDashboard({
  openPOs,
  inTransitPOs,
  completedPOs,
}) {
  const navigate = useNavigate();

  const awaitingCount = Math.max(0, openPOs.length - inTransitPOs.length);
  const totalOrders = openPOs.length + completedPOs.length;

  const orderSegments = [
    { label: 'Completed', value: completedPOs.length, color: '#10b981' },
    { label: 'In transit', value: inTransitPOs.length, color: '#2563eb' },
    { label: 'Awaiting dispatch', value: awaitingCount, color: '#f59e0b' },
  ];

  return (
    <div className="w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0f172a]">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Your assigned purchase orders and delivery status
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/supplier-portal')}
          className="self-start sm:self-auto bg-[#2563eb] hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer"
        >
          Open supplier portal
        </button>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-6">
        <div className="bg-white p-5 rounded-xl border border-gray-200">
          <p className="text-xs font-medium text-slate-500">Open purchase orders</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-2">{openPOs.length}</h3>
          <p className="text-xs text-slate-400 mt-2">Awaiting confirmation or dispatch</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200">
          <p className="text-xs font-medium text-slate-500">In transit</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-2">{inTransitPOs.length}</h3>
          <p className="text-xs text-slate-400 mt-2">Active shipments</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200">
          <p className="text-xs font-medium text-slate-500">Completed orders</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-2">{completedPOs.length}</h3>
          <p className="text-xs text-slate-400 mt-2">Delivered or closed</p>
        </div>
      </div>

      {/* Donut Chart + Purchase Orders Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-gray-200 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Order status breakdown</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Summary of your active and completed purchase orders
            </p>

            <div className="flex items-center justify-between gap-4 my-6">
              <StatusDonutChart
                segments={orderSegments}
                total={totalOrders}
                centerLabel="orders"
              />

              <div className="flex-1 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-blue-600">{completedPOs.length} orders</span>
                  <span className="w-32 text-center py-1 rounded-md border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-700">
                    Completed
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-blue-600">{inTransitPOs.length} orders</span>
                  <span className="w-32 text-center py-1 rounded-md border border-blue-200 bg-blue-50 text-xs font-semibold text-blue-700">
                    In transit
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-blue-600">{awaitingCount} orders</span>
                  <span className="w-32 text-center py-1 rounded-md border border-amber-200 bg-amber-50 text-xs font-semibold text-amber-700">
                    Awaiting
                  </span>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/supplier-portal')}
            className="w-full py-2.5 px-4 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-blue-600 transition-colors cursor-pointer"
          >
            Manage deliveries
          </button>
        </div>

        <div className="lg:col-span-7 bg-white p-6 rounded-xl border border-gray-200 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Your purchase orders</h3>
            <p className="text-xs text-slate-400 mt-0.5 mb-4">
              {openPOs.length} open {openPOs.length === 1 ? 'order' : 'orders'} requiring action
            </p>

            <div className="overflow-x-auto">
              {openPOs.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No open purchase orders right now.</p>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-y border-gray-100">
                      <th className="py-3 px-4">Order ID</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs divide-y divide-gray-100">
                    {openPOs.map((po) => (
                      <tr
                        key={po.id}
                        onClick={() => navigate('/supplier-portal')}
                        className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 px-4 font-semibold text-slate-700">{po.id}</td>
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
            onClick={() => navigate('/supplier-portal')}
            className="w-full mt-5 py-2.5 px-4 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-blue-600 transition-colors cursor-pointer"
          >
            View purchase orders
          </button>
        </div>
      </div>
    </div>
  );
}