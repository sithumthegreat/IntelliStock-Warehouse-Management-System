
import { useEffect, useState } from 'react'

import Badge from '../../components/Badge'
import Card from '../../components/Card'
import StatCard from '../../components/StatCard'
import Table from '../../components/Table'

import { useAuth } from '../../context/AuthContext'
import {
  fetchForecastHistory,
  fetchForecastRunDetails,
} from '../../api/ForecastHistoryApi'

const formatNumber = (value) => {
  if (value === null || value === undefined) return '—'

  return Number(value).toLocaleString(undefined, {
    maximumFractionDigits: 2,
  })
}

const formatDate = (value) => {
  if (!value) return '—'

  return new Date(value).toLocaleString()
}

const formatStatus = (status) => {
  if (!status) return 'Unknown'

  return status.replaceAll('_', ' ')
}

export default function ForecastHistoryTab() {
  const { getAccessToken } = useAuth()

  const [runs, setRuns] = useState([])
  const [details, setDetails] = useState([])
  const [selectedRunId, setSelectedRunId] = useState(null)

  const [loading, setLoading] = useState(true)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [error, setError] = useState('')
  const [detailsError, setDetailsError] = useState('')

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')

  // Load saved forecast runs from Spring Boot.
  const loadHistory = async () => {
    setLoading(true)
    setError('')

    try {
      const data = await fetchForecastHistory(getAccessToken)
      setRuns(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Failed to load forecast history:', err)
      setError(err.message || 'Unable to load forecast history.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadHistory()
  }, [])

  // Load product-level forecasts for the selected run.
  useEffect(() => {
    if (!selectedRunId) {
      setDetails([])
      return
    }

    let cancelled = false

    const loadDetails = async () => {
      setDetailsLoading(true)
      setDetailsError('')
      setDetails([])

      try {
        const data = await fetchForecastRunDetails(
          selectedRunId,
          getAccessToken
        )

        if (!cancelled) {
          setDetails(Array.isArray(data) ? data : [])
        }
      } catch (err) {
        console.error('Failed to load forecast details:', err)

        if (!cancelled) {
          setDetailsError(
            err.message || 'Unable to load forecast details.'
          )
        }
      } finally {
        if (!cancelled) {
          setDetailsLoading(false)
        }
      }
    }

    loadDetails()

    return () => {
      cancelled = true
    }
  }, [selectedRunId, getAccessToken])

  // Export selected forecast run as CSV.
  const exportCSV = () => {
    if (!selectedRunId || !details.length) {
      window.alert('Select a forecast run with records first.')
      return
    }

    const selectedRun = runs.find(
      (run) => run.runId === selectedRunId
    )

    if (!selectedRun) return

    const headers = [
      'Run ID',
      'Model Name',
      'Model Version',
      'Product ID',
      'Product Name',
      'Category',
      'Unit',
      'Period Type',
      'Period Start',
      'Period End',
      'Predicted Demand',
      'Lower Bound',
      'Upper Bound',
      'Confidence Score',
      'Actual Sales',
      'MAE',
      'RMSE',
      'MAPE',
      'Forecast Status',
    ]

    const escapeCSV = (value) => {
      if (value === null || value === undefined) return ''

      return `"${String(value).replaceAll('"', '""')}"`
    }

    const rows = details.map((item) => [
      selectedRun.runId,
      selectedRun.modelName,
      selectedRun.modelVersion,
      item.productId,
      item.productName,
      item.category,
      item.unit,
      item.periodType,
      item.periodStart,
      item.periodEnd,
      item.predictedDemand,
      item.lowerBound,
      item.upperBound,
      item.confidenceScore,
      item.actualQuantity,
      item.mae,
      item.rmse,
      item.mape,
      item.status,
    ])

    const csvContent = [
      headers.map(escapeCSV).join(','),
      ...rows.map((row) => row.map(escapeCSV).join(',')),
    ].join('\r\n')

    const blob = new Blob(
      ['\uFEFF' + csvContent],
      { type: 'text/csv;charset=utf-8;' }
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `forecast-history-${selectedRun.runId}.csv`

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    URL.revokeObjectURL(url)
  }

  const evaluatedRows = details.filter(
    (item) =>
      item.actualQuantity !== null &&
      item.actualQuantity !== undefined
  )

  const averageMae = evaluatedRows.length
    ? evaluatedRows.reduce(
        (sum, item) => sum + Number(item.mae || 0),
        0
      ) / evaluatedRows.length
    : null

  const stats = [
    {
      label: 'Forecast runs',
      value: runs.length,
      note: 'Runs stored in the database',
    },
    {
      label: 'Forecast records',
      value: selectedRunId ? details.length : '—',
      note: 'Records in selected run',
    },
    {
      label: 'Evaluated forecasts',
      value: selectedRunId ? evaluatedRows.length : '—',
      note: 'Records with actual sales',
    },
    {
      label: 'Average MAE',
      value: averageMae === null ? '—' : formatNumber(averageMae),
      note: 'Mean absolute error',
    },
  ]

  const filteredRuns = runs.filter((run) => {
    const searchValue = search.toLowerCase()

    const matchesSearch =
      (run.modelName || '').toLowerCase().includes(searchValue) ||
      (run.runId || '').toLowerCase().includes(searchValue)

    const matchesFilter =
      filter === 'All' ||
      (filter === 'Completed' &&
        run.runStatus?.toUpperCase() === 'COMPLETED') ||
      (filter === 'Failed' &&
        run.runStatus?.toUpperCase() === 'FAILED') ||
      (filter === 'Running' &&
        run.runStatus?.toUpperCase() === 'RUNNING')

    return matchesSearch && matchesFilter
  })

  const runColumns = [
    {
      header: 'Run ID',
      cell: (row) => <b>{row.runId}</b>,
    },
    {
      header: 'Forecast model',
      cell: (row) => (
        <div>
          <p className="font-semibold">{row.modelName}</p>
          <p className="text-[11px] text-muted">
            Version {row.modelVersion}
          </p>
        </div>
      ),
    },
    {
      header: 'Run date',
      cell: (row) => formatDate(row.runDate),
    },
    {
      header: 'Horizon',
      cell: (row) => `${row.forecastHorizon} periods`,
    },
    {
      header: 'Trigger',
      cell: (row) => formatStatus(row.triggerType),
    },
    {
      header: 'Forecasts',
      cell: (row) => formatNumber(row.forecastCount),
    },
    {
      header: 'Status',
      cell: (row) => {
        const status = row.runStatus?.toUpperCase()

        return (
          <Badge
            tone={
              status === 'COMPLETED'
                ? 'green'
                : status === 'FAILED'
                  ? 'red'
                  : 'amber'
            }
          >
            {formatStatus(row.runStatus)}
          </Badge>
        )
      },
    },
    {
      header: 'Action',
      cell: (row) => (
        <button
          onClick={() => setSelectedRunId(row.runId)}
          className="font-semibold text-brand hover:underline"
        >
          {selectedRunId === row.runId ? 'Selected' : 'View details'}
        </button>
      ),
    },
  ]

  const detailColumns = [
    {
      header: 'Product',
      cell: (row) => (
        <div>
          <p className="font-semibold">{row.productName}</p>
          <p className="text-[11px] text-muted">{row.productId}</p>
        </div>
      ),
    },
    {
      header: 'Period',
      cell: (row) => (
        <div>
          <p>{row.periodStart || '—'}</p>
          <p className="text-[11px] text-muted">
            to {row.periodEnd || '—'}
          </p>
        </div>
      ),
    },
    {
      header: 'Predicted demand',
      cell: (row) => formatNumber(row.predictedDemand),
    },
    {
      header: 'Lower bound',
      cell: (row) => formatNumber(row.lowerBound),
    },
    {
      header: 'Upper bound',
      cell: (row) => formatNumber(row.upperBound),
    },
    {
      header: 'Actual sales',
      cell: (row) => formatNumber(row.actualQuantity),
    },
    {
      header: 'MAE',
      cell: (row) => formatNumber(row.mae),
    },
    {
      header: 'RMSE',
      cell: (row) => formatNumber(row.rmse),
    },
    {
      header: 'MAPE',
      cell: (row) =>
        row.mape === null || row.mape === undefined
          ? '—'
          : `${formatNumber(row.mape)}%`,
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold">Forecast History</h2>
          <p className="mt-1 text-xs text-muted">
            Review forecast runs saved in the IntelliStock database
            and compare predictions with actual sales.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportCSV}
            disabled={!details.length || detailsLoading}
            className="rounded-lg border border-line bg-white px-4 py-2.5 text-xs font-bold text-brand disabled:cursor-not-allowed disabled:opacity-50"
          >
            Export CSV
          </button>

          <button
            onClick={loadHistory}
            disabled={loading}
            className="rounded-lg bg-brand px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : 'Refresh history'}
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <Card
        title="Saved Forecast Runs"
        subtitle="Forecast runs retrieved from the Spring Boot backend."
      >
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search model or run ID..."
            className="w-full rounded-lg border border-line px-3 py-2 text-xs outline-none focus:border-brand sm:max-w-xs"
          />

          <div className="flex flex-wrap gap-2">
            {['All', 'Completed', 'Failed', 'Running'].map((item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                  filter === item
                    ? 'border-[#bcd6ff] bg-[#eaf2ff] text-brand'
                    : 'border-line bg-white text-muted'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="py-10 text-center text-xs text-muted">
            Loading forecast history...
          </p>
        ) : error ? (
          <div className="py-8 text-center">
            <p className="font-semibold text-red-600">
              Failed to load forecast history
            </p>
            <p className="mt-2 text-xs text-muted">{error}</p>
          </div>
        ) : filteredRuns.length ? (
          <Table columns={runColumns} rows={filteredRuns} />
        ) : (
          <div className="py-10 text-center">
            <p className="font-semibold">No forecast runs found</p>
            <p className="mt-1 text-xs text-muted">
              No saved runs match your current search or filter.
            </p>
          </div>
        )}
      </Card>

      <Card
        title="Forecast Run Details"
        subtitle={
          selectedRunId
            ? `Product-level predictions for ${selectedRunId}`
            : 'Select a forecast run above to inspect its predictions.'
        }
      >
        {detailsLoading ? (
          <p className="py-10 text-center text-xs text-muted">
            Loading forecast details...
          </p>
        ) : detailsError ? (
          <p className="py-8 text-center text-xs text-red-600">
            {detailsError}
          </p>
        ) : details.length ? (
          <Table columns={detailColumns} rows={details} />
        ) : (
          <div className="py-8 text-center text-xs text-muted">
            {selectedRunId
              ? 'This forecast run has no product-level forecast records.'
              : 'Select a run to view its forecast records.'}
          </div>
        )}
      </Card>
    </div>
  )
}
