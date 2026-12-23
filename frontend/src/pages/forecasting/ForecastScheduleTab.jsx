import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import Badge from '../../components/Badge'
import Card from '../../components/Card'
import StatCard from '../../components/StatCard'
import Table from '../../components/Table'

import {
  fetchForecastSchedules,
  createForecastSchedule,
  updateForecastSchedule,
  updateForecastScheduleStatus,
} from '../../api/ForecastScheduleApi'

const formatDate = (value) => {
  if (!value) return 'Not available'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Not available' : date.toLocaleString()
}

export default function ForecastScheduleTab() {
  const { getAccessToken } = useAuth()

  const [schedules, setSchedules] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [editingId, setEditingId] = useState(null)

  const [frequency, setFrequency] = useState('DAILY')
  const [scheduledTime, setScheduledTime] = useState('06:00')
  const [timezone, setTimezone] = useState('Asia/Colombo')

  const loadSchedules = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const result = await fetchForecastSchedules(getAccessToken)
      setSchedules(Array.isArray(result) ? result : [])
    } catch (err) {
      setError(err.message || 'Unable to load forecast schedules.')
    } finally {
      setLoading(false)
    }
  }, [getAccessToken])

  useEffect(() => {
    loadSchedules()
  }, [loadSchedules])

  const resetForm = () => {
    setFrequency('DAILY')
    setScheduledTime('06:00')
    setTimezone('Asia/Colombo')
    setEditingId(null)
  }

  const saveSchedule = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    const payload = {
      frequency,
      scheduledTime: `${scheduledTime}:00`,
      timezone,
      active: true,
    }

    try {
      if (editingId) {
        const existing = schedules.find(
          (item) => item.scheduleId === editingId
        )

        await updateForecastSchedule(
          editingId,
          { ...payload, active: existing?.active ?? true },
          getAccessToken
        )
        setSuccess('Forecast schedule updated successfully.')
      } else {
        await createForecastSchedule(payload, getAccessToken)
        setSuccess('Forecast schedule created successfully.')
      }

      resetForm()
      await loadSchedules()
    } catch (err) {
      setError(err.message || 'Unable to save forecast schedule.')
    } finally {
      setSaving(false)
    }
  }

  const editSchedule = (schedule) => {
    setEditingId(schedule.scheduleId)
    setFrequency(schedule.frequency)
    setScheduledTime(String(schedule.scheduledTime || '06:00').slice(0, 5))
    setTimezone(schedule.timezone || 'Asia/Colombo')
    setError('')
    setSuccess('')
  }

  const toggleSchedule = async (schedule) => {
    setError('')
    setSuccess('')

    try {
      await updateForecastScheduleStatus(
        schedule.scheduleId,
        !schedule.active,
        getAccessToken
      )
      setSuccess(
        schedule.active
          ? 'Schedule paused successfully.'
          : 'Schedule activated successfully.'
      )
      await loadSchedules()
    } catch (err) {
      setError(err.message || 'Unable to update schedule status.')
    }
  }

  const activeCount = schedules.filter((item) => item.active).length

  const columns = [
    {
      header: 'Schedule ID',
      cell: (row) => (
        <div>
          <b>{row.scheduleId}</b>
          <p className="mt-1 text-[10px] text-muted">
            {row.modelName || 'Adaptive Ensemble Forecaster'}
          </p>
        </div>
      ),
    },
    {
      header: 'Frequency',
      cell: (row) => row.frequency,
    },
    {
      header: 'Execution time',
      cell: (row) => `${String(row.scheduledTime || '').slice(0, 5)} (${row.timezone})`,
    },
    {
      header: 'Next run',
      cell: (row) => row.active ? formatDate(row.nextRunAt) : 'Paused',
    },
    {
      header: 'Last run',
      cell: (row) => formatDate(row.lastRunAt),
    },
    {
      header: 'Status',
      cell: (row) => row.active
        ? <Badge tone="green">Active</Badge>
        : <Badge tone="amber">Paused</Badge>,
    },
    {
      header: 'Actions',
      cell: (row) => (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => editSchedule(row)}
            className="text-xs font-semibold text-brand hover:underline"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => toggleSchedule(row)}
            className="text-xs font-semibold text-brand hover:underline"
          >
            {row.active ? 'Pause' : 'Activate'}
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold">Forecast Scheduling</h2>
        <p className="mt-1 text-xs text-muted">
          Configure recurring demand forecasting runs and monitor their execution.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-xs text-green-700">
          {success}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Total schedules"
          value={schedules.length}
          note="Configured schedules"
        />
        <StatCard
          label="Active schedules"
          value={activeCount}
          note="Currently enabled"
        />
        <StatCard
          label="Paused schedules"
          value={schedules.length - activeCount}
          note="Currently disabled"
        />
      </div>

      <Card
        title={editingId ? 'Edit Forecast Schedule' : 'Create Forecast Schedule'}
        subtitle="Configure the automatic forecasting execution frequency and time."
      >
        <form onSubmit={saveSchedule} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Frequency
              </label>
              <select
                value={frequency}
                onChange={(event) => setFrequency(event.target.value)}
                className="w-full rounded-lg border border-line px-3 py-2 text-xs"
              >
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                Execution time
              </label>
              <input
                type="time"
                value={scheduledTime}
                onChange={(event) => setScheduledTime(event.target.value)}
                required
                className="w-full rounded-lg border border-line px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                Timezone
              </label>
              <select
                value={timezone}
                onChange={(event) => setTimezone(event.target.value)}
                className="w-full rounded-lg border border-line px-3 py-2 text-xs"
              >
                <option value="Asia/Colombo">Asia/Colombo (Sri Lanka)</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-brand px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingId ? 'Update schedule' : 'Create schedule'}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-line px-4 py-2.5 text-xs font-semibold"
              >
                Cancel
              </button>
            )}

            <button
              type="button"
              onClick={loadSchedules}
              disabled={loading}
              className="rounded-lg border border-line px-4 py-2.5 text-xs font-semibold"
            >
              Refresh
            </button>
          </div>
        </form>
      </Card>

      <Card
        title="Configured Schedules"
        subtitle="Schedules retrieved from the forecasting backend."
      >
        {loading ? (
          <p className="py-8 text-center text-xs text-muted">
            Loading schedules...
          </p>
        ) : schedules.length ? (
          <Table columns={columns} rows={schedules} />
        ) : (
          <p className="py-8 text-center text-xs text-muted">
            No forecast schedules found. Create your first schedule above.
          </p>
        )}
      </Card>

      <Card
        title="Automatic Execution"
        subtitle="How scheduled forecasting works."
      >
        <div className="space-y-2 text-xs leading-5 text-muted">
          <p>
            Active schedules are checked by the Spring Boot scheduler every
            minute. When a schedule becomes due, the Adaptive Ensemble
            Forecasting Engine is triggered.
          </p>
          <p>
            Forecast execution uses the backend forecasting pipeline and
            persists generated forecast records in the database.
          </p>
          <p>
            All displayed schedule information is retrieved from the backend,
            rather than browser localStorage.
          </p>
        </div>
      </Card>
    </div>
  )
}