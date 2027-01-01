import { useCallback, useEffect, useMemo, useState } from 'react'

import Badge from '../../components/Badge'
import Card from '../../components/Card'
import StatCard from '../../components/StatCard'
import { useAuth } from '../../context/AuthContext'

import {
  fetchPendingApprovals,
  approveForecastRun,
  rejectProductInRun,
} from '../../api/ForecastApprovalApi'

const formatNumber = (value) =>
  Number(value || 0).toLocaleString(undefined, {
    maximumFractionDigits: 2,
  })

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString() : '—'

const getConfidence = (value) =>
  `${formatNumber(Number(value || 0) * 100)}%`

export default function ForecastApprovalTab() {
  const { getAccessToken } = useAuth()

  const [forecasts, setForecasts] = useState([])
  const [expandedRuns, setExpandedRuns] = useState({})
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [reviewedCount, setReviewedCount] = useState(0)

  const loadForecasts = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await fetchPendingApprovals(getAccessToken)
      setForecasts(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Failed to load pending forecasts.')
    } finally {
      setLoading(false)
    }
  }, [getAccessToken])

  useEffect(() => {
    loadForecasts()
  }, [loadForecasts])

  const groupedRuns = useMemo(() => {
    const runs = new Map()

    forecasts.forEach((forecast) => {
      const runId = forecast.runId || 'UNKNOWN'

      if (!runs.has(runId)) {
        runs.set(runId, {
          runId,
          forecasts: [],
          products: new Map(),
        })
      }

      const run = runs.get(runId)
      run.forecasts.push(forecast)

      const productId = forecast.productId || 'UNKNOWN'

      if (!run.products.has(productId)) {
        run.products.set(productId, [])
      }

      run.products.get(productId).push(forecast)
    })

    return Array.from(runs.values()).map((run) => ({
      ...run,
      products: Array.from(run.products.entries())
        .map(([productId, productForecasts]) => ({
          productId,
          forecasts: productForecasts.sort(
            (a, b) =>
              new Date(a.periodStart || a.forecastDate) -
              new Date(b.periodStart || b.forecastDate)
          ),
        }))
        .sort((a, b) => a.productId.localeCompare(b.productId)),
    }))
  }, [forecasts])

  const toggleRun = (runId) => {
    setExpandedRuns((previous) => ({
      ...previous,
      [runId]: !previous[runId],
    }))
  }

  const handleApproveRun = async (run) => {
    if (processing) return

    const confirmed = window.confirm(
      `Approve all ${run.forecasts.length} pending forecasts in this run?`
    )

    if (!confirmed) return

    setProcessing(`approve:${run.runId}`)
    setError('')
    setSuccess('')

    try {
      const result = await approveForecastRun(
        run.runId,
        getAccessToken
      )

      const count = Array.isArray(result) ? result.length : run.forecasts.length

      setReviewedCount((previous) => previous + count)
      setSuccess(
        `${count} forecasts in ${run.runId} approved successfully.`
      )

      await loadForecasts()
    } catch (err) {
      setError(err.message || 'Could not approve the forecasting run.')
    } finally {
      setProcessing('')
    }
  }

  const openRejectDialog = (runId, productId) => {
    setRejectTarget({ runId, productId })
    setRejectionReason('')
    setError('')
    setSuccess('')
  }

  const handleRejectProduct = async () => {
    if (!rejectTarget || processing) return

    if (!rejectionReason.trim()) {
      setError('Please provide a reason for rejecting this product.')
      return
    }

    const run = groupedRuns.find(
      (item) => item.runId === rejectTarget.runId
    )

    const product = run?.products.find(
      (item) => item.productId === rejectTarget.productId
    )

    if (!product) return

    const confirmed = window.confirm(
      `Reject ${product.productId} and all ${product.forecasts.length} pending forecast periods in this run?`
    )

    if (!confirmed) return

    setProcessing(`reject:${rejectTarget.productId}`)
    setError('')
    setSuccess('')

    try {
      const result = await rejectProductInRun(
        rejectTarget.runId,
        rejectTarget.productId,
        rejectionReason.trim(),
        getAccessToken
      )

      const count = Array.isArray(result)
        ? result.length
        : product.forecasts.length

      setReviewedCount((previous) => previous + count)
      setSuccess(
        `${product.productId}: ${count} forecast periods rejected successfully.`
      )

      setRejectTarget(null)
      setRejectionReason('')

      await loadForecasts()
    } catch (err) {
      setError(err.message || 'Could not reject this product.')
    } finally {
      setProcessing('')
    }
  }

  const allPendingCount = forecasts.length

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold">Forecast Approval</h2>
          <p className="mt-1 text-xs text-muted">
            Review forecasts by forecasting run and make product-level decisions.
          </p>
        </div>

        <button
          onClick={loadForecasts}
          disabled={loading || Boolean(processing)}
          className="rounded-lg border border-line px-4 py-2.5 text-xs font-bold disabled:opacity-50"
        >
          Refresh forecasts
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Pending forecasts"
          value={allPendingCount}
          note="Awaiting manager decision"
        />

        <StatCard
          label="Pending runs"
          value={groupedRuns.length}
          note="Forecasting executions"
        />

        <StatCard
          label="Reviewed this session"
          value={reviewedCount}
          note="Forecast decisions submitted"
        />
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg bg-green-50 p-3 text-xs text-green-700">
          {success}
        </div>
      )}

      <Card
        title="Pending Forecast Runs"
        subtitle="Forecasts are grouped by forecasting run and product."
      >
        {loading ? (
          <p className="py-8 text-center text-xs text-muted">
            Loading pending forecasts...
          </p>
        ) : groupedRuns.length === 0 ? (
          <div className="py-8 text-center">
            <p className="font-semibold">No pending forecasts</p>
            <p className="mt-1 text-xs text-muted">
              All available forecasts have been reviewed.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedRuns.map((run) => {
              const isExpanded = Boolean(expandedRuns[run.runId])
              const periods = run.forecasts
                .map((item) => item.periodStart || item.forecastDate)
                .filter(Boolean)
                .sort((a, b) => new Date(a) - new Date(b))

              const firstPeriod = periods[0]
              const lastPeriod = periods[periods.length - 1]

              return (
                <div
                  key={run.runId}
                  className="overflow-hidden rounded-xl border border-line"
                >
                  <div className="flex flex-col gap-3 bg-surface-secondary p-4 lg:flex-row lg:items-center lg:justify-between">
                    <button
                      onClick={() => toggleRun(run.runId)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold">
                          {run.runId}
                        </span>
                        <Badge tone="amber">Pending approval</Badge>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                        <span>{run.products.length} products</span>
                        <span>{run.forecasts.length} forecasts</span>
                        <span>
                          {formatDate(firstPeriod)}
                          {lastPeriod && firstPeriod !== lastPeriod
                            ? ` – ${formatDate(lastPeriod)}`
                            : ''}
                        </span>
                      </div>
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => toggleRun(run.runId)}
                        className="rounded-lg border border-line px-3 py-2 text-xs font-semibold"
                      >
                        {isExpanded ? 'Collapse' : 'View products'}
                        <span className="ml-2">
                          {isExpanded ? '▲' : '▼'}
                        </span>
                      </button>

                      <button
                        onClick={() => handleApproveRun(run)}
                        disabled={Boolean(processing)}
                        className="rounded-lg bg-green-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                      >
                        {processing === `approve:${run.runId}`
                          ? 'Approving...'
                          : 'Approve Entire Run'}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="space-y-3 p-4">
                      {run.products.map((product) => (
                        <div
                          key={product.productId}
                          className="overflow-hidden rounded-lg border border-line"
                        >
                          <div className="flex flex-col justify-between gap-2 border-b border-line bg-surface-secondary px-3 py-3 sm:flex-row sm:items-center">
                            <div>
                              <p className="text-sm font-bold">
                                {product.productId}
                              </p>
                              <p className="mt-1 text-xs text-muted">
                                {product.forecasts.length} pending forecast period(s)
                              </p>
                            </div>

                            <button
                              onClick={() =>
                                openRejectDialog(run.runId, product.productId)
                              }
                              disabled={Boolean(processing)}
                              className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 disabled:opacity-50"
                            >
                              Reject Product
                            </button>
                          </div>

                          <div className="overflow-x-auto">
                            <table className="w-full min-w-[650px] text-left text-xs">
                              <thead>
                                <tr className="border-b border-line text-muted">
                                  <th className="px-3 py-3 font-semibold">
                                    Forecast period
                                  </th>
                                  <th className="px-3 py-3 font-semibold">
                                    Predicted demand
                                  </th>
                                  <th className="px-3 py-3 font-semibold">
                                    Lower range
                                  </th>
                                  <th className="px-3 py-3 font-semibold">
                                    Upper range
                                  </th>
                                  <th className="px-3 py-3 font-semibold">
                                    Confidence
                                  </th>
                                </tr>
                              </thead>

                              <tbody>
                                {product.forecasts.map((forecast) => (
                                  <tr
                                    key={forecast.forecastId}
                                    className="border-b border-line last:border-0"
                                  >
                                    <td className="px-3 py-3">
                                      {formatDate(forecast.periodStart || forecast.forecastDate)}
                                      {forecast.periodEnd
                                        ? ` – ${formatDate(forecast.periodEnd)}`
                                        : ''}
                                    </td>
                                    <td className="px-3 py-3 font-semibold">
                                      {formatNumber(forecast.predictedDemand)}
                                    </td>
                                    <td className="px-3 py-3">
                                      {formatNumber(forecast.lowerBound)}
                                    </td>
                                    <td className="px-3 py-3">
                                      {formatNumber(forecast.upperBound)}
                                    </td>
                                    <td className="px-3 py-3">
                                      {getConfidence(forecast.confidenceScore)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </Card>

      {rejectTarget && (
        <Card
          title={`Reject ${rejectTarget.productId}`}
          subtitle={`Run: ${rejectTarget.runId}`}
        >
          <p className="mb-3 text-xs text-muted">
            This will reject all pending forecast periods for this product within this run.
          </p>

          <label className="mb-2 block text-xs font-semibold">
            Rejection reason (required)
          </label>

          <textarea
            value={rejectionReason}
            onChange={(event) => setRejectionReason(event.target.value)}
            rows={3}
            disabled={Boolean(processing)}
            placeholder="Explain why this product forecast is being rejected..."
            className="w-full rounded-lg border border-line p-3 text-xs outline-none focus:border-brand"
          />

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={handleRejectProduct}
              disabled={Boolean(processing)}
              className="rounded-lg bg-red-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
            >
              {processing.startsWith('reject:')
                ? 'Rejecting...'
                : 'Confirm Rejection'}
            </button>

            <button
              onClick={() => {
                setRejectTarget(null)
                setRejectionReason('')
                setError('')
              }}
              disabled={Boolean(processing)}
              className="rounded-lg border border-line px-4 py-2.5 text-xs font-bold"
            >
              Cancel
            </button>
          </div>
        </Card>
      )}
    </div>
  )
}