export default function SHAPWaterfall({ explanation }) {
  if (!explanation) return null

  const allContributions = explanation.feature_names.map((name, index) => ({
    name: name.replace('Sales ', ''),
    value: Number(explanation.shap_values[index]),
  }))

  // Keep the ten strongest contributors and aggregate the remainder.
  const ranked = [...allContributions].sort(
    (a, b) => Math.abs(b.value) - Math.abs(a.value)
  )

  const visible = ranked.slice(0, 10)
  const remaining = ranked.slice(10)

  const contributions = [...visible]

  if (remaining.length) {
    contributions.push({
      name: 'Other weeks',
      value: remaining.reduce((sum, item) => sum + item.value, 0),
    })
  }

  const baseline = Number(explanation.base_value)
  const prediction = Number(explanation.prediction)

  let cumulative = baseline

  const steps = contributions.map((item) => {
    const start = cumulative
    cumulative += item.value

    return {
      ...item,
      start,
      end: cumulative,
    }
  })

  const values = [
    baseline,
    prediction,
    ...steps.flatMap((step) => [step.start, step.end]),
  ]

  const minimum = Math.min(...values)
  const maximum = Math.max(...values)
  const padding = Math.max((maximum - minimum) * 0.15, 10)
  const yMin = minimum - padding
  const yMax = maximum + padding

  const width = 900
  const height = 390
  const left = 65
  const right = 880
  const top = 35
  const bottom = 285
  const plotHeight = bottom - top

  const y = (value) =>
    bottom - ((value - yMin) / (yMax - yMin)) * plotHeight

  const barWidth = 34
  const gap = (right - left - barWidth) / (steps.length + 1)
  const x = (index) => left + index * gap

  const format = (value) =>
    Number(value).toLocaleString('en-US', {
      maximumFractionDigits: 1,
    })

  const shortLabel = (name) => {
    if (name === 'Other weeks') return name

    const isoDate = name.match(/\d{4}-\d{2}-\d{2}/)?.[0]
    const date = isoDate
      ? new Date(`${isoDate}T00:00:00`)
      : new Date(name)

    if (Number.isNaN(date.getTime())) return name

    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      timeZone: 'UTC',
    })
  }

  return (
    <div className="w-full min-w-0 max-w-full space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-[#f3f6fb] p-3">
          <p className="text-xs text-muted">Reference baseline</p>
          <p className="mt-1 text-lg font-bold">{format(baseline)}</p>
        </div>

        <div className="rounded-lg bg-[#f3f6fb] p-3">
          <p className="text-xs text-muted">Final prediction</p>
          <p className="mt-1 text-lg font-bold">{format(prediction)}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-xs">
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#16a884]" />
          Increases demand
        </span>
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#e5484d]" />
          Decreases demand
        </span>
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#64748b]" />
          Baseline / prediction
        </span>
      </div>

      <div className="w-full min-w-0 max-w-full overflow-hidden rounded-lg border border-line bg-white">
        <svg
          className="block h-auto w-full"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="SHAP waterfall showing the ten strongest weekly contributions and the combined remaining contributions"
        >
          {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
            const value = yMin + fraction * (yMax - yMin)
            const position = y(value)

            return (
              <g key={fraction}>
                <line
                  x1={left - 5}
                  x2={right}
                  y1={position}
                  y2={position}
                  stroke="#e8edf3"
                  strokeDasharray="3 4"
                />
                <text
                  x={left - 10}
                  y={position + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#64748b"
                >
                  {format(value)}
                </text>
              </g>
            )
          })}

          <text x={left} y="17" fontSize="11" fill="#64748b">
            Predicted demand (units)
          </text>

          {/* Starting baseline */}
          <rect
            x={x(0)}
            y={y(baseline)}
            width={barWidth}
            height={bottom - y(baseline)}
            rx="3"
            fill="#64748b"
          />

          <text
            x={x(0) + barWidth / 2}
            y={bottom + 20}
            textAnchor="middle"
            fontSize="10"
            fill="#334155"
          >
            Base
          </text>

          {/* Cumulative contribution bars */}
          {steps.map((step, index) => {
            const currentX = x(index + 1)
            const positive = step.value >= 0
            const topY = Math.min(y(step.start), y(step.end))
            const barHeight = Math.max(
              Math.abs(y(step.start) - y(step.end)),
              1.5
            )

            return (
              <g key={`${step.name}-${index}`}>
                <line
                  x1={x(index) + barWidth}
                  x2={currentX}
                  y1={y(step.start)}
                  y2={y(step.start)}
                  stroke="#94a3b8"
                  strokeDasharray="3 3"
                />

                <rect
                  x={currentX}
                  y={topY}
                  width={barWidth}
                  height={barHeight}
                  rx="2"
                  fill={positive ? '#16a884' : '#e5484d'}
                >
                  <title>
                    {step.name}: {positive ? '+' : ''}
                    {step.value.toFixed(3)}
                    {' | '}
                    {format(step.start)} to {format(step.end)}
                  </title>
                </rect>

                <text
                  x={currentX + barWidth / 2}
                  y={bottom + 20}
                  textAnchor="end"
                  fontSize="10"
                  fill="#64748b"
                  transform={`rotate(-45 ${currentX + barWidth / 2} ${bottom + 20})`}
                >
                  {shortLabel(step.name)}
                </text>
              </g>
            )
          })}

          {/* Final prediction */}
          <line
            x1={x(steps.length) + barWidth}
            x2={x(steps.length + 1)}
            y1={y(prediction)}
            y2={y(prediction)}
            stroke="#94a3b8"
            strokeDasharray="3 3"
          />

          <rect
            x={x(steps.length + 1)}
            y={y(prediction)}
            width={barWidth}
            height={bottom - y(prediction)}
            rx="3"
            fill="#64748b"
          />

          <text
            x={x(steps.length + 1) + barWidth / 2}
            y={bottom + 20}
            textAnchor="middle"
            fontSize="10"
            fill="#334155"
          >
            Final
          </text>
        </svg>
      </div>

      <p className="text-xs text-muted">
        Showing the 10 strongest weekly contributions. All remaining weekly
        contributions are combined into Other weeks. The complete contribution
        total is preserved.
      </p>
    </div>
  )
}