import React from 'react';

export default function StatusDonutChart({
  segments = [],
  total = 0,
  centerLabel = 'items',
}) {
  const safeTotal = Math.max(total, 1);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
      <svg viewBox="0 0 140 140" className="w-36 h-36 -rotate-90">
        {/* Background track */}
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="#f1f5f9"
          strokeWidth="16"
        />

        {segments.map((seg, idx) => {
          const value = Number(seg.value) || 0;
          const segLen = (value / safeTotal) * circumference;
          const dashOffset = -cumulativeOffset;
          cumulativeOffset += segLen;

          if (value <= 0) return null;

          return (
            <circle
              key={`${seg.label}-${idx}`}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth="16"
              strokeDasharray={`${segLen} ${circumference}`}
              strokeDashoffset={dashOffset}
            />
          );
        })}
      </svg>

      {/* Center total label */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xl font-extrabold text-slate-900 leading-none">
          {total}
        </span>
        <span className="text-[11px] text-slate-500 mt-1">{centerLabel}</span>
      </div>
    </div>
  );
}