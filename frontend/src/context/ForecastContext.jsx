import { createContext, useCallback, useContext, useState } from 'react'
import usePersistentState from '../hooks/usePersistentState'
import { runForecastFromDatabase } from '../services/forecastApi'

const ForecastContext = createContext(null)

export function ForecastProvider({ children }) {
  // The latest result is saved in the browser, so it is still there after a refresh
  const [result, setResult] = usePersistentState('is_forecast_result', null)
  const [status, setStatus] = useState('idle') // idle | running | error
  const [error, setError] = useState('')

  const run = useCallback(
    async (months = 3) => {
      setStatus('running')
      setError('')
      try {
        setResult(await runForecastFromDatabase(months))
        setStatus('idle')
      } catch (problem) {
        setError(problem.message)
        setStatus('error')
      }
    },
    [setResult],
  )

  return <ForecastContext.Provider value={{ result, status, error, run }}>{children}</ForecastContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useForecast = () => useContext(ForecastContext)