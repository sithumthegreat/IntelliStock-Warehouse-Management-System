import React from 'react';
import { useNavigate } from 'react-router-dom';
import StatusDonutChart from './StatusDonutChart';

export default function RequesterDashboard({
  pendingRequests,
  approvedRequests,
  dispatchedRequests,
}) {
  const navigate = useNavigate();

  const totalRequests =
    pendingRequests.length + approvedRequests.length + dispatchedRequests.length;

  const requestSegments = [
    { label: 'Dispatched', value: dispatchedRequests.length, color: '#10b981' },
    { label: 'Approved', value: approvedRequests.length, color: '#2563eb' },
    { label: 'Pending', value: pendingRequests.length, color: '#f59e0b' },
  ];

  return (
    <div className="w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0f172a]">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Track your submitted stock requests and fulfillment status
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/requests')}
          className="self-start sm:self-auto bg-[#2563eb] hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer"
        >
          View requests
        </button>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-6">
        <div className="bg-white p-5 rounded-xl border border-gray-200">
          <p className="text-xs font-medium text-slate-500">Pending requests</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-2">{pendingRequests.length}</h3>
          <p className="text-xs text-slate-400 mt-2">Awaiting approval</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200">
          <p className="text-xs font-medium text-slate-500">Approved requests</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-2">{approvedRequests.length}</h3>
          <p className="text-xs text-slate-400 mt-2">Being prepared</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200">
          <p className="text-xs font-medium text-slate-500">Dispatched / completed</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-2">
            {dispatchedRequests.length}
          </h3>
          <p className="text-xs text-slate-400 mt-2">Fulfilled requests</p>
        </div>
      </div>

      {/* Donut Chart + Pending Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-gray-200 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Request status breakdown</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Overview of all your stock requests
            </p>

            <div className="flex items-center justify-between gap-4 my-6">
              <StatusDonutChart
                segments={requestSegments}
                total={totalRequests}
                centerLabel="requests"
              />

              <div className="flex-1 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-blue-600">
                    {dispatchedRequests.length} requests
                  </span>
                  <span className="w-28 text-center py-1 rounded-md border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-700">
                    Dispatched
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-blue-600">
                    {approvedRequests.length} requests
                  </span>
                  <span className="w-28 text-center py-1 rounded-md border border-blue-200 bg-blue-50 text-xs font-semibold text-blue-700">
                    Approved
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-blue-600">
                    {pendingRequests.length} requests
                  </span>
                  <span className="w-28 text-center py-1 rounded-md border border-amber-200 bg-amber-50 text-xs font-semibold text-amber-700">
                    Pending
                  </span>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/requests')}
            className="w-full py-2.5 px-4 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-blue-600 transition-colors cursor-pointer"
          >
            Create or manage requests
          </button>
        </div>

        <div className="lg:col-span-7 bg-white p-6 rounded-xl border border-gray-200 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Your pending requests</h3>
            <p className="text-xs text-slate-400 mt-0.5 mb-4">
              Recent requests awaiting warehouse action
            </p>

            {pendingRequests.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No pending requests right now.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {pendingRequests.map((req) => (
                  <div key={req.id} className="py-3 text-xs">
                    <p className="font-semibold text-slate-800">{req.summary}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{req.id}</p>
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