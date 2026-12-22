import Badge from '../../components/Badge'
import Card from '../../components/Card'
import StatCard from '../../components/StatCard'
import Table from '../../components/Table'
import { useForecast } from '../../context/ForecastContext'
import { buildModels } from '../../utils/forecastView'

export default function ModelsTab() {
  const { result, status, run } = useForecast()

  if (!result) {
    return (
      <Card title="Model management">
        <p className="text-[#718096]">Run a forecast to see how the models compare.</p>
      </Card>
    )
  }

  const view = buildModels(result)
  const running = status === 'running'

  const comparisonColumns = [
    { header: 'Model', cell: (m) => <b>{m.model}</b> },
    { header: 'MAE', cell: (m) => m.mae.toFixed(1) },
    { header: 'RMSE', cell: (m) => m.rmse.toFixed(1) },
    { header: 'MAPE', cell: (m) => `${m.mape.toFixed(1)}%` },
    { header: 'Most accurate for', cell: (m) => (m.isBlend ? '—' : `${m.wins} of ${view.products} products`) },
    {
      header: 'Status',
      cell: (m) =>
        m.isBlend ? (
          <Badge tone="green">Final forecast</Badge>
        ) : m.inBlend > 0 ? (
          <Badge tone="blue">In the blend ({m.inBlend})</Badge>
        ) : (
          <span className="text-[#8794a6]">Not selected</span>
        ),
    },
  ]

  const productColumns = [
    { header: 'Product', cell: (p) => <b>{p.name}</b> },
    { header: 'Best single model', cell: (p) => `${p.best} (MAE ${p.bestMae.toFixed(1)})` },
    { header: 'Blend used', cell: (p) => p.mix },
    { header: 'Blend MAE', cell: (p) => p.blendMae.toFixed(1) },
    { header: 'Blend MAPE', cell: (p) => `${p.blendMape.toFixed(1)}%` },
  ]

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Models compared" value={view.modelCount} note="Statistical, Prophet and XGBoost" />
        <StatCard
          label="Final forecast error"
          value={`${view.blend.mape.toFixed(1)}%`}
          note="MAPE of the blend, tested 4 weeks ahead"
        />
        <StatCard label="Backtests per product" value={view.tests} note="Each one forecasts 4 unseen weeks" />
      </div>

      <Card
        title="Model comparison"
        subtitle="Average error across all products. Lower is better."
        action={
          <button
            onClick={() => run(3)}
            disabled={running}
            className="cursor-pointer rounded-lg bg-[#1677ff] px-4 py-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {running ? 'Retraining…' : 'Retrain models'}
          </button>
        }
      >
        <Table columns={comparisonColumns} rows={view.comparison} />
        <p className="mt-3 text-[11px] leading-relaxed text-[#718096]">
          MAE is the average miss in units per week. RMSE is similar, but big misses count more. MAPE is the average
          miss as a percentage of what really sold.
        </p>
      </Card>

      <Card
        title="Best model per product"
        subtitle="The two most accurate models for each product are blended, and the more accurate one gets more weight."
      >
        <Table columns={productColumns} rows={view.perProduct} />
      </Card>

      <Card title="How to read this" subtitle="What the numbers do and do not tell you">
        <ul className="list-disc space-y-2 pl-5 text-xs leading-relaxed text-[#475569]">
          <li>
            Each model is tested by pretending it is an earlier week: it forecasts the next 4 weeks, and we compare
            that with what really sold.
          </li>
          <li>
            Retrain models runs the whole process again on the latest sales data. Every model is trained from scratch
            each time.
          </li>
          <li>
            With a short sales history the best models are often close together. A difference of a few tenths of a
            unit is normal noise, which is why the engine blends two models instead of trusting one winner.
          </li>
        </ul>
      </Card>
    </div>
  )
}