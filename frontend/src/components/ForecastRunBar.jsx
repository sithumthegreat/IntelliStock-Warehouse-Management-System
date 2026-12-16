import { useForecast } from '../context/ForecastContext'

const dateText = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })

export default function ForecastRunBar() {
  const { result, status, error, run } = useForecast()
  const running = status === 'running'
  const products = result ? new Set(result.forecasts.map((r) => r.product_id)).size : 0

  return (
    <div className="mb-4 rounded-[14px] border border-[#e5eaf2] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-bold">{result ? 'Latest forecast' : 'No forecast has been run yet'}</p>
          <p className="mt-0.5 text-[11px] text-[#718096]">
            {running
              ? 'Running the models… this can take up to a minute.'
              : result
                ? `Made on ${dateText(result.as_of)} · last sales week starts ${dateText(result.last_data_week)} · ${products} products`
                : 'Run a forecast to replace the sample data below with real predictions.'}
          </p>
        </div>
        <button
          onClick={() => run(3)}
          disabled={running}
          className="cursor-pointer rounded-lg bg-[#1677ff] px-4 py-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {running ? 'Running…' : 'Run forecast'}
        </button>
      </div>
            {!running && result?.notes?.map((note) => (
        <p key={note} className="mt-3 rounded-lg bg-[#fff4de] p-3 text-xs font-semibold text-[#b7791f]">
          {note}
        </p>
      ))}
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-[#fdecec] p-3 text-xs font-semibold text-[#c53030]">
          {error}
        </p>
      )}
    </div>
  )
}