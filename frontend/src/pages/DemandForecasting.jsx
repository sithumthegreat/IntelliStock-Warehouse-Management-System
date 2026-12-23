import { useEffect, useState } from 'react'

import Card from '../components/Card'
import ForecastRunBar from '../components/ForecastRunBar'
import Tabs from '../components/Tabs'

import { listProducts } from '../services/forecastApi'
import {
  fetchBusinessEvents,
  createBusinessEvent,
  deleteBusinessEvent,
} from '../services/BusinessEventApi'

import { useAuth } from '../context/AuthContext'

import BusinessContextTab from './forecasting/BusinessContextTab'
import DashboardTab from './forecasting/DashboardTab'
import ModelsTab from './forecasting/ModelsTab'
import ForecastHistoryTab from './forecasting/ForecastHistoryTab'
import ForecastScheduleTab from './forecasting/ForecastScheduleTab'

const TABS = [
  'Dashboard',
  'Business Context',
  'Models',
  'History',
  'Schedule',
  'Approval',
  'Alerts',
]

export default function DemandForecasting() {
  const [activeTab, setActiveTab] = useState('Dashboard')
  const [events, setEvents] = useState([])
  const [products, setProducts] = useState([])
  const [eventsLoading, setEventsLoading] = useState(true)
  const [eventError, setEventError] = useState('')

  const { getAccessToken } = useAuth()

  useEffect(() => {
    let mounted = true

    const loadData = async () => {
      setEventsLoading(true)
      setEventError('')

      const results = await Promise.allSettled([
        fetchBusinessEvents(getAccessToken),
        listProducts(),
      ])

      if (!mounted) return

      if (results[0].status === 'fulfilled') {
        setEvents(results[0].value)
      } else {
        setEventError(
          results[0].reason?.message || 'Failed to load business events.'
        )
      }

      if (results[1].status === 'fulfilled') {
        setProducts(results[1].value)
      } else {
        console.error('Failed to load products:', results[1].reason)
      }

      setEventsLoading(false)
    }

    loadData()

    return () => {
      mounted = false
    }
  }, [])

  const addEvent = async (event) => {
    setEventError('')

    try {
      const savedEvent = await createBusinessEvent(event, getAccessToken)

      setEvents((current) => [...current, savedEvent])

      return savedEvent
    } catch (error) {
      setEventError(error.message || 'Failed to save business event.')
      throw error
    }
  }

  const removeEvent = async (id) => {
    setEventError('')

    try {
      await deleteBusinessEvent(id, getAccessToken)

      setEvents((current) =>
        current.filter((event) => event.id !== id)
      )
    } catch (error) {
      setEventError(error.message || 'Failed to delete business event.')
      throw error
    }
  }

  return (
    <>
      <ForecastRunBar />

      <Tabs
        tabs={TABS}
        active={activeTab}
        onChange={setActiveTab}
      />

      {eventError && (
        <div className="mb-4 rounded-lg border border-[#f3caca] bg-[#fff1f1] p-3 text-xs font-semibold text-[#c53030]">
          {eventError}
        </div>
      )}

      {activeTab === 'Dashboard' && (
        <DashboardTab
          events={events}
          onGoToApproval={() => setActiveTab('Approval')}
        />
      )}

      {activeTab === 'Business Context' && (
        eventsLoading ? (
          <Card title="Business context">
            <p className="py-6 text-center text-sm text-[#718096]">
              Loading business events...
            </p>
          </Card>
        ) : (
          <BusinessContextTab
            events={events}
            onAdd={addEvent}
            onRemove={removeEvent}
            products={products}
          />
        )
      )}

      {activeTab === 'Models' && <ModelsTab />}

      {activeTab === 'History' && <ForecastHistoryTab />}

      {activeTab === 'Schedule' && <ForecastScheduleTab />}

      {![
        'Dashboard',
        'Business Context',
        'Models',
        'History',
        'Schedule',
      ].includes(activeTab) && (
        <Card title={activeTab}>
          <p className="text-[#718096]">
            This tab will be built later.
          </p>
        </Card>
      )}
    </>
  )
}