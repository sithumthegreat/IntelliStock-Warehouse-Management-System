import React from 'react'
import { useNavigate } from 'react-router-dom'

/*
HELP & SUPPORT PAGE
Owner: dahami dias (Index: 245022A)
Purpose: Provides quick-access navigation cards, real-time searchable FAQs,
an inline and modal support request workflow, local submission confirmation,
and current prototype system status indicators.
Note for Team: This component has no sidebar/navbar so it can be imported
directly into the main application layout.
*/

export default function HelpSupportPage() {
  const navigate = useNavigate()

  return (
    <div className="w-full space-y-6">
      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0f172a] mt-0.5">
            Help &amp; Support
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Guides, FAQs and support.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/requests')}
          className="self-start sm:self-auto bg-[#2563eb] hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-xs font-semibold transition-colors shadow-sm cursor-pointer"
        >
          Back to requests
        </button>
      </div>

      {/* BLOCK 1: 3 QUICK-LINK CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-lg bg-slate-50 border border-gray-100 flex items-center justify-center text-slate-500 mb-4">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="7" />
                <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
              </svg>
            </div>
            <h2 className="text-sm font-bold text-slate-900">Getting started</h2>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Learn how to submit and track your stock requests.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/requests')}
            className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer self-start"
          >
            View requests <span aria-hidden="true">→</span>
          </button>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-lg bg-slate-50 border border-gray-100 flex items-center justify-center text-slate-500 mb-4">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <rect x="4" y="4" width="16" height="16" rx="2" />
                <path strokeLinecap="round" d="M8 9h8M8 13h5" />
              </svg>
            </div>
            <h2 className="text-sm font-bold text-slate-900">Guides &amp; workflows</h2>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Track request status, quantities and approval progress.
            </p>
          </div>

          <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 self-start">
            Understand statuses <span aria-hidden="true">→</span>
          </span>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-lg bg-slate-50 border border-gray-100 flex items-center justify-center text-slate-500 mb-4">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7l9 6 9-6" />
              </svg>
            </div>
            <h2 className="text-sm font-bold text-slate-900">Contact support</h2>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Submit a local support request for evaluation purposes.
            </p>
          </div>

          <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 self-start">
            Create support request <span aria-hidden="true">→</span>
          </span>
        </div>
      </div>
    </div>
  )
}