import { useMemo } from 'react'
import { rupiah } from '../lib/format'

export default function RevenueChart({ data, height = 180 }) {
  const { points, area, max } = useMemo(() => {
    const max = Math.max(...data.map((d) => d.value), 1)
    const w = 100
    const h = 100
    const step = w / Math.max(data.length - 1, 1)
    const pts = data.map((d, i) => {
      const x = i * step
      const y = h - (d.value / max) * h * 0.86 - 4
      return [x, y]
    })
    const line = pts.map(([x, y]) => `${x},${y}`).join(' ')
    const area = `0,${h} ${line} ${w},${h}`
    return { points: line, area, max }
  }, [data])

  return (
    <div className="w-full">
      <div className="relative" style={{ height }}>
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5b8bd0" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#5b8bd0" stopOpacity="0" />
            </linearGradient>
          </defs>

          {[0, 25, 50, 75, 100].map((y) => (
            <line
              key={y}
              x1="0"
              y1={y}
              x2="100"
              y2={y}
              stroke="#e2e8f0"
              strokeWidth="0.35"
              vectorEffect="non-scaling-stroke"
            />
          ))}

          <polygon points={area} fill="url(#revFill)" />
          <polyline
            points={points}
            fill="none"
            stroke="#2f5bb7"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      <div className="mt-2 flex justify-between text-[10px] font-semibold text-slate-400">
        {data.map((d, i) => (
          <span key={d.day} className={i % 2 === 1 ? 'hidden sm:inline' : ''}>
            {d.day}
          </span>
        ))}
      </div>
      <p className="mt-1 text-[11px] text-slate-400">
        Puncak {rupiah(max, { compact: true })} · 14 hari terakhir
      </p>
    </div>
  )
}
