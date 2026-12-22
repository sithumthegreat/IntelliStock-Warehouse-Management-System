import { useEffect, useMemo, useState } from 'react'
import { useRole, ROLES } from '../context/RoleContext'
import { useAuth } from '../context/AuthContext'
import {
  approveStockRequest,
  confirmStockReceipt,
  createStockRequest,
  deleteStockRequest,
  dispatchStockRequest,
  fetchStockRequests,
  rejectStockRequest,
  updateStockRequest,
} from '../api/incomingRequestApi'
import { fetchInventoryProducts } from '../api/StockMovementApi'

export default function IncomingRequestsPage() {
  const { currentRole } = useRole()
  const { currentUser } = useAuth()

  // Exact role-based permissions matching RoleContext.jsx
  const isRequester = currentRole === ROLES.REQUESTER
  const isManagerOrAdmin =
    currentRole === ROLES.MANAGER || currentRole === ROLES.ADMIN

  // Live API states
  const [requests, setRequests] = useState([])
  const [products, setProducts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [bannerMessage, setBannerMessage] = useState('')

  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [reviewRequest, setReviewRequest] = useState(null)
  const [detailRequest, setDetailRequest] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [modalError, setModalError] = useState('')
  const [editingRequestId, setEditingRequestId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Create / Edit Request Form (Requesting Entity)
  const [newReqForm, setNewReqForm] = useState({
    requiredDate: '',
    purpose: '',
    items: [{ sku: '', requestedQuantity: 10 }],
  })

  // Review / Partial Approval Form (Warehouse Manager / Administrator)
  const [approvedQtyMap, setApprovedQtyMap] = useState({})
  const [managerRemarks, setManagerRemarks] = useState('')

  async function loadAllData() {
    setIsLoading(true)
    setPageError('')
    try {
      const [reqList, prodList] = await Promise.all([
        fetchStockRequests(),
        fetchInventoryProducts(),
      ])
      setRequests(reqList)
      setProducts(prodList)
    } catch (err) {
      setPageError(
        err.message ||
          'Failed to load stock requests. Check that Spring Boot is running on port 8080.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadAllData()
  }, [])

  // KPI Metrics
  const kpis = useMemo(() => {
    return {
      pending: requests.filter((r) => r.status === 'PENDING').length,
      readyToDispatch: requests.filter(
        (r) => r.status === 'APPROVED' || r.status === 'PARTIALLY_APPROVED'
      ).length,
      partialCount: requests.filter((r) => r.isPartial).length,
      inTransit: requests.filter((r) => r.status === 'DISPATCHED').length,
    }
  }, [requests])

  const filteredRequests = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return requests.filter((req) => {
      const matchesStatus = statusFilter === 'ALL' || req.status === statusFilter
      const matchesSearch =
        !q ||
        req.requestId.toLowerCase().includes(q) ||
        req.requesterName.toLowerCase().includes(q) ||
        req.purpose.toLowerCase().includes(q) ||
        req.items.some(
          (i) =>
            i.productName.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q)
        )
      return matchesStatus && matchesSearch
    })
  }, [requests, searchQuery, statusFilter])

  function getStatusBadge(status) {
    switch (status) {
      case 'PENDING':
        return 'bg-[#fef3c7] text-[#b45309]'
      case 'PARTIALLY_APPROVED':
        return 'bg-[#ffedd5] text-[#c2410c]'
      case 'APPROVED':
        return 'bg-[#dcfce7] text-[#15803d]'
      case 'DISPATCHED':
        return 'bg-[#dbeafe] text-[#1d4ed8]'
      case 'RECEIVED':
        return 'bg-[#f1f5f9] text-[#334155]'
      case 'REJECTED':
        return 'bg-[#fee2e2] text-[#dc2626]'
      default:
        return 'bg-[#f1f5f9] text-[#475569]'
    }
  }

  function getRoleBadgeStyle() {
    if (isManagerOrAdmin) return 'bg-[#dbeafe] text-[#1d4ed8]'
    if (isRequester) return 'bg-[#f3e8ff] text-[#7e22ce]'
    return 'bg-[#f1f5f9] text-[#475569]'
  }

  function getRoleSubtitle() {
    if (isManagerOrAdmin) {
      return 'Review incoming requests, allocate full or partial stock, and dispatch approved orders.'
    }
    if (isRequester) {
      return 'Submit replenishment requests, track partial approvals, and confirm deliveries.'
    }
    return `Viewing live stock request status in read-only mode (${currentRole}).`
  }

  function closeCreateModal() {
    setShowCreateModal(false)
    setEditingRequestId(null)
    setModalError('')
  }

  function openNewRequestModal(prefillItems = null, prefillPurpose = '') {
    setModalError('')
    setEditingRequestId(null)
    const defaultSku = products[0]?.sku || ''
    setNewReqForm({
      requiredDate: '',
      purpose: prefillPurpose,
      items:
        prefillItems && prefillItems.length > 0
          ? prefillItems
          : [{ sku: defaultSku, requestedQuantity: 10 }],
    })
    setShowCreateModal(true)
  }

  function openEditModal(req) {
    setModalError('')
    setEditingRequestId(req.requestId)
    setNewReqForm({
      requiredDate: req.requiredDate || '',
      purpose: req.purpose || '',
      items: req.items.map((item) => ({
        sku: item.sku,
        requestedQuantity: item.requestedQuantity,
      })),
    })
    setShowCreateModal(true)
  }

  function handleRequestShortfall(req) {
    const shortfallItems = req.items
      .filter((item) => item.shortfallQuantity > 0)
      .map((item) => ({
        sku: item.sku,
        requestedQuantity: item.shortfallQuantity,
      }))

    if (shortfallItems.length === 0) return
    openNewRequestModal(
      shortfallItems,
      `Shortfall replenishment for ${req.requestId} (unfulfilled balance)`
    )
  }

  function openReviewModal(req) {
    setModalError('')
    const initialMap = {}
    req.items.forEach((item) => {
      initialMap[item.itemId] = Math.min(item.requestedQuantity, item.currentAvailableStock)
    })
    setApprovedQtyMap(initialMap)
    setManagerRemarks('')
    setReviewRequest(req)
  }

  async function handleCreateSubmit(e) {
    e.preventDefault()
    setModalError('')
    setIsSubmitting(true)
    try {
      const cleanedItems = newReqForm.items
        .filter((i) => i.sku && Number(i.requestedQuantity) > 0)
        .map((i) => ({
          sku: i.sku,
          requestedQuantity: Number(i.requestedQuantity),
        }))

      if (cleanedItems.length === 0) {
        throw new Error('Add at least one valid product and quantity.')
      }

      const skus = cleanedItems.map((i) => i.sku)
      if (new Set(skus).size !== skus.length) {
        throw new Error('Duplicate product detected. Combine quantities onto a single line.')
      }

      const payload = {
        requiredDate: newReqForm.requiredDate || null,
        purpose: newReqForm.purpose,
        items: cleanedItems,
      }

      if (editingRequestId) {
        const updated = await updateStockRequest(
          editingRequestId,
          payload,
          currentRole
        )
        setRequests((prev) =>
          prev.map((r) => (r.requestId === updated.requestId ? updated : r))
        )
        closeCreateModal()
        setBannerMessage(`Updated pending request ${updated.requestId}.`)
      } else {
        const created = await createStockRequest(
          payload,
          currentRole,
          currentUser?.email
        )
        setRequests((prev) => [created, ...prev])
        closeCreateModal()
        setBannerMessage(`Request ${created.requestId} submitted to Warehouse Manager queue.`)
      }
    } catch (err) {
      setModalError(err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return
    setPageError('')
    setBannerMessage('')
    setIsDeleting(true)
    try {
      await deleteStockRequest(deleteTarget.requestId, currentRole)
      setRequests((prev) => prev.filter((r) => r.requestId !== deleteTarget.requestId))
      setBannerMessage(`Deleted pending request ${deleteTarget.requestId}.`)
      setDeleteTarget(null)
    } catch (err) {
      setPageError(err.message)
      setDeleteTarget(null)
    } finally {
      setIsDeleting(false)
    }
  }

  async function handleApproveSubmit(e) {
    e.preventDefault()
    if (!reviewRequest) return
    setModalError('')
    setIsSubmitting(true)
    try {
      const updated = await approveStockRequest(
        reviewRequest.requestId,
        {
          approvedQuantities: approvedQtyMap,
          managerRemarks,
        },
        currentRole,
        currentUser?.email
      )
      setReviewRequest(null)
      await loadAllData()
      setBannerMessage(
        updated.status === 'PARTIALLY_APPROVED'
          ? `Partially approved ${updated.requestId} and reserved allocated stock.`
          : `Approved ${updated.requestId} in full and reserved stock.`
      )
    } catch (err) {
      setModalError(err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleRejectFromModal() {
    if (!reviewRequest) return
    setModalError('')
    setIsSubmitting(true)
    try {
      const updated = await rejectStockRequest(
        reviewRequest.requestId,
        managerRemarks || 'Insufficient warehouse inventory to fulfill request.',
        currentRole,
        currentUser?.email
      )
      setReviewRequest(null)
      await loadAllData()
      setBannerMessage(`Rejected request ${updated.requestId}.`)
    } catch (err) {
      setModalError(err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDispatch(req) {
    setPageError('')
    setBannerMessage('')
    try {
      const updated = await dispatchStockRequest(
        req.requestId,
        currentRole,
        currentUser?.email
      )
      await loadAllData()
      setBannerMessage(
        `Dispatched ${updated.requestId}. Physical stock deducted and logged in Stock Movements.`
      )
    } catch (err) {
      setPageError(err.message)
    }
  }

  async function handleConfirmReceipt(req) {
    setPageError('')
    setBannerMessage('')
    try {
      const updated = await confirmStockReceipt(req.requestId, currentRole)
      await loadAllData()
      setBannerMessage(`Confirmed delivery receipt for ${updated.requestId}.`)
    } catch (err) {
      setPageError(err.message)
    }
  }

  const isCurrentReviewPartial =
    reviewRequest &&
    reviewRequest.items.some(
      (item) => Number(approvedQtyMap[item.itemId] ?? 0) < item.requestedQuantity
    )

  return (
    <div className="space-y-6">
      {/* Header & Role-Gated Primary CTA */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2.5">
            <span className="rounded-md bg-[#dcfce7] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.5px] text-[#15803d]">
              • LIVE NEON DB
            </span>
            <span
              className={`rounded-md px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.5px] ${getRoleBadgeStyle()}`}
            >
              ACTIVE ROLE: {currentRole}
            </span>
          </div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-[#0f172a]">
            Incoming Stock Requests
          </h1>
          <p className="mt-1 text-[13.5px] text-[#64748b]">{getRoleSubtitle()}</p>
        </div>

        {isRequester && (
          <button
            onClick={() => openNewRequestModal()}
            disabled={isLoading || products.length === 0}
            className="mt-2 rounded-[9px] bg-brand px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
          >
            + New Stock Request
          </button>
        )}
      </div>

      {/* Feedback Banners */}
      {bannerMessage && (
        <div className="flex items-center justify-between rounded-xl border border-[#bbf7d0] bg-[#f0fdf4] px-5 py-3.5 text-[13px] font-semibold text-[#15803d]">
          <span>{bannerMessage}</span>
          <button onClick={() => setBannerMessage('')} className="text-xs font-bold">
            ✕
          </button>
        </div>
      )}

      {pageError && (
        <div className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-5 py-3.5 text-[13px] font-semibold text-[#b91c1c]">
          {pageError}
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-line bg-white p-5">
          <div className="text-[11px] font-bold uppercase tracking-[0.6px] text-[#64748b]">
            PENDING REVIEW
          </div>
          <div className="mt-2 text-[26px] font-extrabold text-[#b45309]">{kpis.pending}</div>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <div className="text-[11px] font-bold uppercase tracking-[0.6px] text-[#64748b]">
            READY TO DISPATCH
          </div>
          <div className="mt-2 text-[26px] font-extrabold text-[#15803d]">
            {kpis.readyToDispatch}
          </div>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <div className="text-[11px] font-bold uppercase tracking-[0.6px] text-[#64748b]">
            PARTIAL ALLOCATIONS
          </div>
          <div className="mt-2 text-[26px] font-extrabold text-[#c2410c]">
            {kpis.partialCount}
          </div>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <div className="text-[11px] font-bold uppercase tracking-[0.6px] text-[#64748b]">
            DISPATCHED / IN TRANSIT
          </div>
          <div className="mt-2 text-[26px] font-extrabold text-[#1d4ed8]">{kpis.inTransit}</div>
        </div>
      </div>

      {/* Main Requests Table Card */}
      <div className="rounded-2xl border border-line bg-white p-6 shadow-[0_1px_3px_rgba(16,24,40,0.03)]">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search REQ ID, product, or requester..."
              className="w-[260px] rounded-[9px] border border-line bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#1e293b] outline-none focus:border-brand"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-[9px] border border-line bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#1e293b] outline-none focus:border-brand"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending Review</option>
              <option value="PARTIALLY_APPROVED">Partially Approved</option>
              <option value="APPROVED">Approved (Full)</option>
              <option value="DISPATCHED">Dispatched</option>
              <option value="RECEIVED">Received</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-y border-[#f1f5f9] bg-[#f8fafc] text-[10.5px] font-bold uppercase tracking-[0.6px] text-[#64748b]">
                <th className="px-4 py-3.5">REQUEST ID & DATE</th>
                <th className="px-4 py-3.5">REQUESTED ITEMS</th>
                <th className="px-4 py-3.5">ALLOCATION SUMMARY</th>
                <th className="px-4 py-3.5">STATUS</th>
                <th className="px-4 py-3.5">REMARKS / PURPOSE</th>
                <th className="px-4 py-3.5 text-right">ROLE ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9] text-[13px]">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#64748b]">
                    Loading requests from Neon PostgreSQL...
                  </td>
                </tr>
              ) : filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#94a3b8]">
                    No stock requests found.
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req) => {
                  const totalReq = req.items.reduce((s, i) => s + i.requestedQuantity, 0)
                  const totalApp = req.items.reduce((s, i) => s + i.approvedQuantity, 0)
                  const hasShortfall = req.items.some((i) => i.shortfallQuantity > 0)

                  return (
                    <tr key={req.requestId} className="hover:bg-[#f8fafc]/70">
                      <td className="px-4 py-4">
                        <button
                          onClick={() => setDetailRequest(req)}
                          className="font-bold text-brand hover:underline"
                        >
                          {req.requestId}
                        </button>
                        <div className="mt-0.5 text-[11px] text-[#64748b]">
                          {req.formattedDate}
                        </div>
                        <div className="text-[11px] font-medium text-[#94a3b8]">
                          By {req.requesterName}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        {req.items.map((item) => (
                          <div key={item.itemId} className="text-[12.5px]">
                            <span className="font-bold text-[#0f172a]">{item.productName}</span>{' '}
                            <span className="text-[#64748b]">({item.sku})</span>
                          </div>
                        ))}
                      </td>

                      <td className="px-4 py-4">
                        {req.status === 'PENDING' ? (
                          <span className="font-semibold text-[#334155]">
                            {totalReq} units requested
                          </span>
                        ) : req.status === 'REJECTED' ? (
                          <span className="font-semibold text-[#dc2626]">0 / {totalReq} units</span>
                        ) : (
                          <div>
                            <span className="font-extrabold text-[#0f172a]">
                              {totalApp} / {totalReq} units
                            </span>
                            {req.isPartial && (
                              <span className="ml-2 rounded bg-[#ffedd5] px-1.5 py-0.5 text-[10px] font-bold text-[#c2410c]">
                                -{totalReq - totalApp} shortfall
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-block rounded-md px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.4px] ${getStatusBadge(
                            req.status
                          )}`}
                        >
                          {req.status.replace('_', ' ')}
                        </span>
                      </td>

                      <td className="max-w-[240px] px-4 py-4">
                        <div className="truncate text-[12px] text-[#334155]" title={req.purpose}>
                          {req.purpose}
                        </div>
                        {req.managerRemarks && (
                          <div
                            className="mt-1 truncate text-[11px] font-semibold text-[#c2410c]"
                            title={req.managerRemarks}
                          >
                            Manager: {req.managerRemarks}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-4 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          {/* WAREHOUSE MANAGER / ADMINISTRATOR ACTIONS */}
                          {isManagerOrAdmin && req.status === 'PENDING' && (
                            <button
                              onClick={() => openReviewModal(req)}
                              className="rounded-[8px] bg-brand px-3.5 py-1.5 text-[12px] font-semibold text-white hover:opacity-95"
                            >
                              Review & Approve
                            </button>
                          )}

                          {isManagerOrAdmin &&
                            (req.status === 'APPROVED' ||
                              req.status === 'PARTIALLY_APPROVED') && (
                              <button
                                onClick={() => handleDispatch(req)}
                                className="rounded-[8px] bg-[#16a34a] px-3.5 py-1.5 text-[12px] font-semibold text-white hover:opacity-95"
                              >
                                Dispatch Stock
                              </button>
                            )}

                          {/* REQUESTING ENTITY ACTIONS */}
                          {isRequester && req.status === 'PENDING' && (
                            <>
                              <button
                                onClick={() => openEditModal(req)}
                                className="rounded-[8px] border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-[#1e293b] hover:bg-[#f8fafc]"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => setDeleteTarget(req)}
                                className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2] px-3 py-1.5 text-[12px] font-semibold text-[#dc2626] hover:bg-[#fee2e2]"
                              >
                                Delete
                              </button>
                            </>
                          )}

                          {isRequester && req.status === 'DISPATCHED' && (
                            <button
                              onClick={() => handleConfirmReceipt(req)}
                              className="rounded-[8px] bg-[#16a34a] px-3.5 py-1.5 text-[12px] font-semibold text-white hover:opacity-95"
                            >
                              Confirm Receipt
                            </button>
                          )}

                          {isRequester &&
                            req.isPartial &&
                            hasShortfall &&
                            req.status !== 'PENDING' &&
                            req.status !== 'REJECTED' && (
                              <button
                                onClick={() => handleRequestShortfall(req)}
                                className="rounded-[8px] border border-[#fdba74] bg-[#fff7ed] px-3 py-1.5 text-[11.5px] font-bold text-[#c2410c] hover:bg-[#ffedd5]"
                              >
                                Request Shortfall
                              </button>
                            )}

                          <button
                            onClick={() => setDetailRequest(req)}
                            className="rounded-[8px] border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-[#1e293b] hover:bg-[#f8fafc]"
                          >
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: REQUESTING ENTITY — CREATE / EDIT STOCK REQUEST */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-xl rounded-2xl border border-line bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#f1f5f9] pb-3">
              <h3 className="text-[17px] font-bold text-[#0f172a]">
                {editingRequestId
                  ? `Edit Pending Request — ${editingRequestId}`
                  : 'New Stock Request'}
              </h3>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={closeCreateModal}
                className="text-sm font-bold text-[#64748b]"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {modalError && (
                <div className="rounded-lg border border-[#fecaca] bg-[#fef2f2] p-3 text-[12px] font-semibold text-[#dc2626]">
                  {modalError}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase text-[#64748b]">
                  PURPOSE / REQUEST NOTES
                </label>
                <input
                  type="text"
                  required
                  value={newReqForm.purpose}
                  onChange={(e) => setNewReqForm({ ...newReqForm, purpose: e.target.value })}
                  placeholder="e.g. Weekend retail floor replenishment"
                  className="w-full rounded-[9px] border border-line px-3.5 py-2 text-[13px] outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase text-[#64748b]">
                  REQUIRED BY DATE (OPTIONAL)
                </label>
                <input
                  type="date"
                  value={newReqForm.requiredDate}
                  onChange={(e) => setNewReqForm({ ...newReqForm, requiredDate: e.target.value })}
                  className="w-full rounded-[9px] border border-line px-3.5 py-2 text-[13px] outline-none focus:border-brand"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase text-[#64748b]">
                    REQUESTED ITEMS
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setNewReqForm({
                        ...newReqForm,
                        items: [
                          ...newReqForm.items,
                          { sku: products[0]?.sku || '', requestedQuantity: 5 },
                        ],
                      })
                    }
                    className="text-[12px] font-bold text-brand hover:underline"
                  >
                    + Add Line Item
                  </button>
                </div>

                <div className="space-y-2.5">
                  {newReqForm.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2.5">
                      <select
                        value={item.sku}
                        onChange={(e) => {
                          const updated = [...newReqForm.items]
                          updated[idx].sku = e.target.value
                          setNewReqForm({ ...newReqForm, items: updated })
                        }}
                        className="flex-1 rounded-[9px] border border-line px-3 py-2 text-[12.5px]"
                      >
                        {products.map((p) => (
                          <option key={p.sku} value={p.sku}>
                            {p.name} ({p.sku}) — {p.availableStock} avail
                          </option>
                        ))}
                      </select>

                      <input
                        type="number"
                        min="1"
                        step="1"
                        required
                        value={item.requestedQuantity}
                        onChange={(e) => {
                          const updated = [...newReqForm.items]
                          updated[idx].requestedQuantity = e.target.value
                          setNewReqForm({ ...newReqForm, items: updated })
                        }}
                        className="w-24 rounded-[9px] border border-line px-3 py-2 text-[12.5px]"
                      />

                      {newReqForm.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setNewReqForm({
                              ...newReqForm,
                              items: newReqForm.items.filter((_, i) => i !== idx),
                            })
                          }
                          className="px-2 text-xs font-bold text-[#dc2626]"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-[#f1f5f9] pt-4">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={closeCreateModal}
                  className="rounded-[9px] border border-line px-4 py-2 text-[12.5px] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-[9px] bg-brand px-5 py-2 text-[12.5px] font-semibold text-white"
                >
                  {isSubmitting
                    ? editingRequestId
                      ? 'Saving...'
                      : 'Submitting...'
                    : editingRequestId
                      ? 'Save Changes'
                      : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: WAREHOUSE MANAGER — REVIEW & DIRECT PARTIAL APPROVAL */}
      {reviewRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-line bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#f1f5f9] pb-3">
              <div>
                <h3 className="text-[17px] font-bold text-[#0f172a]">
                  Review & Allocate Stock — {reviewRequest.requestId}
                </h3>
                <p className="text-[12px] text-[#64748b]">
                  Requested by {reviewRequest.requesterName}: &quot;{reviewRequest.purpose}&quot;
                </p>
              </div>
              <button
                onClick={() => setReviewRequest(null)}
                className="text-sm font-bold text-[#64748b]"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleApproveSubmit} className="space-y-4">
              {modalError && (
                <div className="rounded-lg border border-[#fecaca] bg-[#fef2f2] p-3 text-[12px] font-semibold text-[#dc2626]">
                  {modalError}
                </div>
              )}

              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full text-left text-[12.5px]">
                  <thead className="bg-[#f8fafc] text-[10.5px] font-bold uppercase text-[#64748b]">
                    <tr>
                      <th className="px-3.5 py-2.5">PRODUCT</th>
                      <th className="px-3.5 py-2.5 text-right">REQUESTED</th>
                      <th className="px-3.5 py-2.5 text-right">UNRESERVED AVAIL</th>
                      <th className="px-3.5 py-2.5 text-right">APPROVE QTY</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f1f5f9]">
                    {reviewRequest.items.map((item) => {
                      const val = approvedQtyMap[item.itemId] ?? item.requestedQuantity
                      return (
                        <tr key={item.itemId}>
                          <td className="px-3.5 py-3 font-bold text-[#0f172a]">
                            {item.productName}{' '}
                            <span className="font-normal text-[#64748b]">({item.sku})</span>
                          </td>
                          <td className="px-3.5 py-3 text-right font-semibold">
                            {item.requestedQuantity}
                          </td>
                          <td className="px-3.5 py-3 text-right font-bold text-[#15803d]">
                            {item.currentAvailableStock}
                          </td>
                          <td className="px-3.5 py-3 text-right">
                            <input
                              type="number"
                              min="0"
                              max={Math.min(item.requestedQuantity, item.currentAvailableStock)}
                              value={val}
                              onChange={(e) =>
                                setApprovedQtyMap({
                                  ...approvedQtyMap,
                                  [item.itemId]: Number(e.target.value),
                                })
                              }
                              className="w-24 rounded-lg border border-line px-2.5 py-1.5 text-right font-bold text-[#0f172a]"
                            />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {isCurrentReviewPartial && (
                <div className="rounded-lg border border-[#fed7aa] bg-[#fff7ed] px-4 py-2.5 text-[12px] font-semibold text-[#c2410c]">
                  Partial allocation detected: this request will be marked as{' '}
                  <strong>PARTIALLY APPROVED</strong> and the Requesting Entity will be notified of
                  the shortfall.
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase text-[#64748b]">
                  MANAGER REMARKS {isCurrentReviewPartial ? '(REQUIRED FOR PARTIAL)' : '(OPTIONAL)'}
                </label>
                <textarea
                  rows={2}
                  required={Boolean(isCurrentReviewPartial)}
                  value={managerRemarks}
                  onChange={(e) => setManagerRemarks(e.target.value)}
                  placeholder="e.g. Allocated all available unreserved units; remaining shortfall awaiting supplier restock."
                  className="w-full rounded-[9px] border border-line px-3.5 py-2 text-[13px] outline-none focus:border-brand"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f1f5f9] pt-4">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleRejectFromModal}
                  className="rounded-[9px] border border-[#fecaca] bg-[#fef2f2] px-4 py-2 text-[12.5px] font-semibold text-[#dc2626] hover:bg-[#fee2e2]"
                >
                  Reject Entire Request
                </button>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setReviewRequest(null)}
                    className="rounded-[9px] border border-line px-4 py-2 text-[12.5px] font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="rounded-[9px] bg-brand px-5 py-2 text-[12.5px] font-semibold text-white"
                  >
                    {isSubmitting
                      ? 'Saving...'
                      : isCurrentReviewPartial
                        ? 'Confirm Partial Approval'
                        : 'Approve Full Quantity'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: REQUEST DETAILS & COMMUNICATION AUDIT TRAIL */}
      {detailRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-line bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#f1f5f9] pb-3">
              <div>
                <h3 className="text-[16px] font-bold text-[#0f172a]">
                  Request Audit — {detailRequest.requestId}
                </h3>
                <p className="text-[11.5px] text-[#64748b]">{detailRequest.formattedDate}</p>
              </div>
              <button
                onClick={() => setDetailRequest(null)}
                className="text-sm font-bold text-[#64748b]"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-[12.5px]">
              <div className="rounded-lg bg-[#f8fafc] p-3">
                <div className="text-[10.5px] font-bold uppercase text-[#64748b]">
                  1. REQUESTING ENTITY ({detailRequest.requesterName})
                </div>
                <p className="mt-1 text-[#0f172a]">{detailRequest.purpose}</p>
              </div>

              {detailRequest.managerRemarks && (
                <div className="rounded-lg border border-[#fed7aa] bg-[#fff7ed] p-3">
                  <div className="text-[10.5px] font-bold uppercase text-[#c2410c]">
                    2. WAREHOUSE MANAGER RESPONSE ({detailRequest.approvedByName || 'Manager'})
                  </div>
                  <p className="mt-1 font-medium text-[#7c2d12]">{detailRequest.managerRemarks}</p>
                </div>
              )}

              <div className="border-t border-[#f1f5f9] pt-2">
                <div className="mb-2 text-[10.5px] font-bold uppercase text-[#64748b]">
                  ITEM BREAKDOWN
                </div>
                {detailRequest.items.map((i) => (
                  <div
                    key={i.itemId}
                    className="flex items-center justify-between border-b border-[#f8fafc] py-2"
                  >
                    <span className="font-semibold text-[#0f172a]">{i.productName}</span>
                    <span className="text-[#334155]">
                      Req: <strong>{i.requestedQuantity}</strong> | Appr:{' '}
                      <strong className="text-[#15803d]">{i.approvedQuantity}</strong> | Disp:{' '}
                      <strong>{i.dispatchedQuantity}</strong>
                    </span>
                  </div>
                ))}
              </div>

              {detailRequest.status !== 'PENDING' && (
                <div className="rounded-lg border border-line bg-[#f8fafc] p-3 text-[11.5px] text-[#64748b]">
                  Editing and deletion are locked because this request has status{' '}
                  <strong>{detailRequest.status.replace('_', ' ')}</strong> (audit trail
                  protection).
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setDetailRequest(null)}
                className="rounded-[9px] border border-line px-4 py-2 text-[12.5px] font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: REQUESTING ENTITY — CONFIRM DELETE PENDING REQUEST */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-xl">
            <h3 className="text-[17px] font-bold text-[#0f172a]">
              Delete Pending Request?
            </h3>
            <p className="mt-2 text-[13px] text-[#475569]">
              This will permanently withdraw <strong>{deleteTarget.requestId}</strong> and remove
              its {deleteTarget.items.length} line item(s) from the Warehouse Manager queue. No
              stock has been reserved or dispatched yet.
            </p>
            <div className="mt-5 flex justify-end gap-2.5 border-t border-[#f1f5f9] pt-4">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-[9px] border border-line px-4 py-2 text-[12.5px] font-semibold text-[#1e293b]"
              >
                Keep Request
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="rounded-[9px] bg-[#dc2626] px-4 py-2 text-[12.5px] font-semibold text-white hover:opacity-95 disabled:opacity-60"
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}