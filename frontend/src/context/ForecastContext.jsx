
import { createContext, useCallback, useContext, useState } from 'react'
import usePersistentState from '../hooks/usePersistentState'
import { generateForecast } from '../services/ForecastGenerationApi'
import { useAuth } from './AuthContext'

const ForecastContext = createContext(null)

export function ForecastProvider({ children }) {
  const [result, setResult] = usePersistentState('is_forecast_result', null)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const { getAccessToken } = useAuth()

  const run = useCallback(async (months = 3) => {
    setStatus('running')
    setError('')

    try {
      const forecastResult = await generateForecast(months, getAccessToken)

      setResult(forecastResult)
      setStatus('idle')

      return forecastResult
    } catch (problem) {
      setError(problem.message || 'Forecast generation failed.')
      setStatus('error')
      throw problem
    }
  }, [getAccessToken, setResult])

  return (
    <ForecastContext.Provider value={{ result, status, error, run }}>
      {children}
    </ForecastContext.Provider>
  )
}

export const useForecast = () => useContext(ForecastContext)
