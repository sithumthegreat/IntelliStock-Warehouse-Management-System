import React, { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

/*
HELP & SUPPORT PAGE
Owner: dahami dias (Index: 245022A)
Purpose: Provides quick-access navigation cards, real-time searchable FAQs,
an inline and modal support request workflow, local submission confirmation,
and current prototype system status indicators.
*/

const FAQ_ITEMS = [
  {
    id: 'import-sales',
    question: 'How do I import sales data?',
    answer:
      'Navigate to Import Center from the left workspace menu, download the CSV template if needed, and upload your historical monthly sales file to validate SKU codes and quantities.',
  },
  {
    id: 'forecasts-generated',
    question: 'How are forecasts generated?',
    answer:
      'IntelliStock evaluates historical monthly demand per SKU using Moving Average, Weighted Moving Average, and Linear Regression models, automatically selecting the lowest-error model.',
  },
  {
    id: 'create-po',
    question: 'How do I create a purchase order?',
    answer:
      'Open Inventory Optimization or Supplier Selection, review low-stock recommendations against safety stock thresholds, and generate a draft purchase order for supplier approval.',
  },
  {
    id: 'record-delivery',
    question: 'How do I record a delivery?',
    answer:
      'Go to Goods Received, select the open purchase order in transit, verify received unit quantities, and confirm intake to update available warehouse stock.',
  },
  {
    id: 'user-roles',
    question: 'How do user roles work?',
    answer:
      'Role-based access controls determine which workspace modules are visible—such as Requesting Entity users submitting stock requests and Warehouse Managers approving replenishment.',
  },
  {
    id: 'changes-saved',
    question: 'Will my changes be saved?',
    answer:
      'Connected inventory and request workflows persist to the backend database, while local prototype forms and simulation scenarios display an on-screen confirmation.',
  },
]

const SYSTEM_STATUS_ITEMS = [
  {
    id: 'frontend',
    title: 'Frontend interface',
    subtitle: 'Running in your browser.',
    badge: 'Available',
    badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    iconType: 'check',
  },
  {
    id: 'backend',
    title: 'Backend and database',
    subtitle: 'Not configured for this prototype.',
    badge: 'Not connected',
    badgeStyle: 'bg-amber-50 text-amber-700 border-amber-200',
    iconType: 'warning',
  },
  {
    id: 'tracking',
    title: 'Request tracking',
    subtitle: 'Request statuses use demonstration data.',
    badge: 'Preview mode',
    badgeStyle: 'bg-amber-50 text-amber-700 border-amber-200',
    iconType: 'warning',
  },
]

const TOPIC_OPTIONS = [
  'General question',
  'Stock request & approval workflow',
  'Inventory & safety stock discrepancy',
  'Demand forecasting & data import',
  'Account & role permissions',
]

export default function HelpSupportPage() {
  const navigate = useNavigate()
  const faqSectionRef = useRef(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [openFaqId, setOpenFaqId] = useState(null)

  const [inlineForm, setInlineForm] = useState({
    topic: 'General question',
    subject: '',
    details: '',
  })

  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false)
  const [modalForm, setModalForm] = useState({
    topic: 'General question',
    subject: '',
    details: '',
  })

  const [isSubmittedModalOpen, setIsSubmittedModalOpen] = useState(false)

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return FAQ_ITEMS
    return FAQ_ITEMS.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q)
    )
  }, [searchQuery])

  const handleToggleFaq = (id) => {
    setOpenFaqId((prev) => (prev === id ? null : id))
  }

  const handleUnderstandStatuses = () => {
    setOpenFaqId('user-roles')
    faqSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleInlineSubmit = (e) => {
    e.preventDefault()
    setInlineForm({ topic: 'General question', subject: '', details: '' })
    setIsSubmittedModalOpen(true)
  }

  const handleModalSubmit = (e) => {
    e.preventDefault()
    setIsRequestModalOpen(false)
    setModalForm({ topic: 'General question', subject: '', details: '' })
    setIsSubmittedModalOpen(true)
  }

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

          <button
            type="button"
            onClick={handleUnderstandStatuses}
            className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer self-start"
          >
            Understand statuses <span aria-hidden="true">→</span>
          </button>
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

          <button
            type="button"
            onClick={() => setIsRequestModalOpen(true)}
            className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer self-start"
          >
            Create support request <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>

      {/* BLOCK 2: LIVE SEARCH BAR */}
      <div className="relative w-full">
        <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-slate-400">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
          </svg>
        </span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search help articles..."
          aria-label="Search help articles"
          className="w-full bg-white border border-gray-200 rounded-xl pl-11 pr-10 py-3 text-xs text-slate-700 placeholder-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="absolute inset-y-0 right-3.5 flex items-center text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      {/* BLOCK 3: FREQUENTLY ASKED QUESTIONS (6 EXPANDABLE ACCORDION ROWS) */}
      <div
        ref={faqSectionRef}
        className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm"
      >
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">
            Frequently asked questions
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Quick answers about the IntelliStock prototype
          </p>
        </div>

        {filteredFaqs.length === 0 ? (
          <div className="py-8 text-center border border-dashed border-gray-200 rounded-lg">
            <p className="text-xs font-medium text-slate-500">
              No help articles match &ldquo;{searchQuery}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-2 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              Reset search filter
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id
              return (
                <div
                  key={faq.id}
                  className="border border-gray-200 rounded-lg overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleFaq(faq.id)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between px-4 py-3 text-left bg-white hover:bg-slate-50/80 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 text-xs font-semibold text-slate-800">
                      <span className="text-slate-400 font-bold w-3 text-center">
                        {isOpen ? '−' : '+'}
                      </span>
                      {faq.question}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {isOpen ? 'Hide' : 'Read'}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-3.5 pt-1 pl-9 text-xs text-slate-600 bg-slate-50/50 border-t border-gray-100 leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* BOTTOM 2-COLUMN GRID: BLOCK 4 (INLINE FORM) & BLOCK 5 (SYSTEM STATUS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* BLOCK 4: SUBMIT A SUPPORT REQUEST (INLINE FORM) */}
        <div className="lg:col-span-6 bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Submit a support request
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 mb-5">
              This form creates a local confirmation only
            </p>

            <form onSubmit={handleInlineSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="inline-topic"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Topic
                </label>
                <select
                  id="inline-topic"
                  value={inlineForm.topic}
                  onChange={(e) =>
                    setInlineForm((prev) => ({ ...prev, topic: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  {TOPIC_OPTIONS.map((topic) => (
                    <option key={topic} value={topic}>
                      {topic}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="inline-subject"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Subject
                </label>
                <input
                  id="inline-subject"
                  type="text"
                  required
                  value={inlineForm.subject}
                  onChange={(e) =>
                    setInlineForm((prev) => ({ ...prev, subject: e.target.value }))
                  }
                  placeholder="Briefly describe the issue"
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="inline-details"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Details
                </label>
                <textarea
                  id="inline-details"
                  rows={4}
                  required
                  value={inlineForm.details}
                  onChange={(e) =>
                    setInlineForm((prev) => ({ ...prev, details: e.target.value }))
                  }
                  placeholder="What were you trying to do? What happened?"
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#2563eb] hover:bg-blue-700 text-white py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors shadow-sm cursor-pointer"
              >
                Submit request
              </button>
            </form>
          </div>
        </div>

        {/* BLOCK 5: SYSTEM STATUS CARD */}
        <div className="lg:col-span-6 bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">System status</h2>
            <p className="text-xs text-slate-400 mt-0.5 mb-5">
              Current prototype service status
            </p>

            <div className="divide-y divide-gray-100">
              {SYSTEM_STATUS_ITEMS.map((item) => (
                <div
                  key={item.id}
                  className="py-4 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                      {item.iconType === 'check' ? (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                        </svg>
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-bold text-slate-800">{item.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{item.subtitle}</p>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold shrink-0 ${item.badgeStyle}`}
                  >
                    {item.badge}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* BLOCK 6: SUBMIT A SUPPORT REQUEST MODAL */}
      {isRequestModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="support-modal-title"
        >
          <div className="bg-white w-full max-w-md rounded-2xl border border-gray-200 shadow-xl p-6 sm:p-7">
            <h2
              id="support-modal-title"
              className="text-lg font-extrabold text-slate-900"
            >
              Submit a support request
            </h2>
            <p className="text-xs text-slate-400 mt-1 mb-5">
              Tell us what you were trying to do and what happened.
            </p>

            <form onSubmit={handleModalSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="modal-topic"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Topic
                </label>
                <select
                  id="modal-topic"
                  value={modalForm.topic}
                  onChange={(e) =>
                    setModalForm((prev) => ({ ...prev, topic: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  {TOPIC_OPTIONS.map((topic) => (
                    <option key={topic} value={topic}>
                      {topic}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="modal-subject"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Subject
                </label>
                <input
                  id="modal-subject"
                  type="text"
                  required
                  value={modalForm.subject}
                  onChange={(e) =>
                    setModalForm((prev) => ({ ...prev, subject: e.target.value }))
                  }
                  placeholder="Briefly describe the issue"
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-details"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Details
                </label>
                <textarea
                  id="modal-details"
                  rows={4}
                  required
                  value={modalForm.details}
                  onChange={(e) =>
                    setModalForm((prev) => ({ ...prev, details: e.target.value }))
                  }
                  placeholder="What were you trying to do? What happened?"
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsRequestModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#2563eb] hover:bg-blue-700 text-xs font-semibold text-white transition-colors shadow-sm cursor-pointer"
                >
                  Submit request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BLOCK 7: SUPPORT REQUEST SUBMITTED CONFIRMATION MODAL */}
      {isSubmittedModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submitted-modal-title"
        >
          <div className="bg-white w-full max-w-md rounded-2xl border border-gray-200 shadow-xl p-6 sm:p-7">
            <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>

            <h2
              id="submitted-modal-title"
              className="text-lg font-extrabold text-slate-900"
            >
              Support request submitted
            </h2>
            <p className="text-xs text-slate-400 mt-1.5 mb-6 leading-relaxed">
              Support request recorded locally. No email or ticketing service is connected.
            </p>

            <button
              type="button"
              onClick={() => setIsSubmittedModalOpen(false)}
              className="px-4 py-2 rounded-lg bg-[#2563eb] hover:bg-blue-700 text-xs font-semibold text-white transition-colors shadow-sm cursor-pointer"
            >
              Back to Help &amp; Support
            </button>
          </div>
        </div>
      )}
    </div>
  )
}