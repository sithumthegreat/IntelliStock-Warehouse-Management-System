import { useState } from 'react'
import Badge from '../../components/Badge'
import Card from '../../components/Card'
import DemandChart from '../../components/DemandChart'
import StatCard from '../../components/StatCard'
import Table from '../../components/Table'
import { useForecast } from '../../context/ForecastContext'
import {
  chartData,
  explainSummary,
  forecastProducts,
  seasonalIndex,
  shapFactors,
  summaryStats,
} from '../../data/forecastData'
import { buildDashboard } from '../../utils/forecastView'

const formatDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })

const eventColumns = [
  { header: 'Event', cell: (e) => <b>{e.name}</b> },
  { header: 'Type', cell: (e) => e.type },
  { header: 'Period', cell: (e) => `${formatDate(e.startDate)} – ${formatDate(e.endDate)}` },
  { header: 'Expected impact', cell: (e) => `${e.impact > 0 ? '+' : ''}${e.impact}% expected demand` },
]

const productColumns = [
  { header: 'Product', cell: (p) => <b>{p.name}</b> },
  { header: 'Forecast (units)', cell: (p) => p.forecast.toLocaleString() },
  { header: 'Interval', cell: (p) => `${p.low.toLocaleString()} – ${p.high.toLocaleString()}` },
  {
    header: 'Confidence',
    cell: (p) => (
      <Badge tone={p.confidence >= 85 ? 'green' : 'amber'}>
        {p.confidence >= 85 ? 'High' : 'Low'} confidence · {p.confidence}%
      </Badge>
    ),
  },
]

export default function DashboardTab({ events, onGoToApproval }) {
  const { result } = useForecast()
  const [monthIndex, setMonthIndex] = useState(0)
  // "live" holds the real forecast once one has been run; until then the sample data is shown
  const live = result ? buildDashboard(result, monthIndex) : null

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        {(live ? live.stats : summaryStats).map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <Card
        title="Demand forecast"
        subtitle={
          live
            ? 'Total monthly sales across all products. Green bars are forecast months.'
            : 'Sample data. Run a forecast above to see real predictions.'
        }
        action={
          <button
            onClick={onGoToApproval}
            className="cursor-pointer rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[#f3f6fb]"
          >
            Go to approval
          </button>
        }
      >
        <DemandChart data={live ? live.chart : chartData} />
        <div className="mt-4 rounded-[10px] border border-[#cfe0ff] bg-[#f2f7ff] p-3.5 text-xs leading-relaxed text-[#2a4a85]">
          <b>Explainability summary</b>
          <br />
          {live
            ? "Each product's forecast blends its two best-scoring models. The range is an 80% range based on how wrong past forecasts were."
            : explainSummary}
        </div>
      </Card>

      <Card
        title="Seasonal trends & context impact"
        subtitle="Seasonal demand index (100 = yearly average); highlighted months are forecast months"
      >
        <DemandChart
          data={seasonalIndex}
          pastLabel="Past seasonal index"
          futureLabel="Forecast months"
          unit=""
          height={240}
        />
        <div className="mt-4">
          <Table columns={eventColumns} rows={events} />
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card
          title="Forecast by product"
          subtitle={
            live
              ? `Demand for ${live.chosenLabel} with an 80% range and confidence`
              : 'Sample data. Next-month demand with confidence interval and score'
          }
          action={
            live && (
              <select
                value={monthIndex}
                onChange={(e) => setMonthIndex(Number(e.target.value))}
                className="rounded-lg border border-[#e5eaf2] bg-white px-3 py-2 text-xs font-semibold"
              >
                {live.months.map((m, i) => (
                  <option key={m.start} value={i}>
                    {m.label}
                  </option>
                ))}
              </select>
            )
          }
        >
          <Table columns={productColumns} rows={live ? live.products : forecastProducts} />
        </Card>

        <Card title="Explainability (SHAP)" subtitle="Top factors driving the forecast">
          <ul>
            {shapFactors.map((f) => (
              <li
                key={f.name}
                className="flex items-center gap-3 border-b border-line py-3 last:border-0"
              >
                <span className="w-40 text-xs">{f.name}</span>

                <div className="h-2.5 flex-1 rounded-full bg-[#eef2f7]">
                  <div
                    className={`h-full rounded-full ${f.impact >= 0 ? 'bg-accent' : 'bg-[#e5484d]'}`}
                    style={{ width: `${Math.abs(f.impact) * 200}%` }}
                  />
                </div>

                <span className="w-12 text-right text-xs font-bold">
                  {f.impact > 0 ? '+' : ''}
                  {f.impact.toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-[10px] border border-[#cfe0ff] bg-[#f2f7ff] p-3.5 text-xs leading-relaxed text-[#2a4a85]">
            Green factors raise demand, red factors lower it. Illustrative values; real SHAP output
            needs the trained model.
          </div>
        </Card>
      </div>
    </div>
  )
}