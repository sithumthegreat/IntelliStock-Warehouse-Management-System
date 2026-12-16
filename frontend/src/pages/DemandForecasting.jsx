import { useEffect, useState } from 'react'
import Card from '../components/Card'
import ForecastRunBar from '../components/ForecastRunBar'
import Tabs from '../components/Tabs'
import { listProducts } from '../services/forecastApi'
import { contextEvents } from '../data/forecastData'
import BusinessContextTab from './forecasting/BusinessContextTab'
import DashboardTab from './forecasting/DashboardTab'
import ModelsTab from './forecasting/ModelsTab'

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
  const [events, setEvents] = useState(contextEvents)
  const [products, setProducts] = useState([])

  useEffect(() => {
    listProducts()
      .then(setProducts)
      .catch((error) => {
        console.error('Failed to load products:', error)
      })
  }, [])

  const addEvent = (event) => {
    setEvents((current) => [
      ...current,
      { ...event, id: Date.now() },
    ])
  }

  const removeEvent = (id) => {
    setEvents((current) =>
      current.filter((event) => event.id !== id)
    )
  }

  return (
    <>
      <ForecastRunBar />

      <Tabs
        tabs={TABS}
        active={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'Dashboard' && (
        <DashboardTab
          events={events}
          onGoToApproval={() => setActiveTab('Approval')}
        />
      )}

      {activeTab === 'Business Context' && (
        <BusinessContextTab
          events={events}
          onAdd={addEvent}
          onRemove={removeEvent}
          products={products}
        />
      )}

      {activeTab === 'Models' && <ModelsTab />}

      {!['Dashboard', 'Business Context', 'Models'].includes(activeTab) && (
        <Card title={activeTab}>
          <p className="text-[#718096]">
            This tab will be built later.
          </p>
        </Card>
      )}
    </>
  )
}