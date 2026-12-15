import { useMemo, useState } from 'react'
import { rupiah } from '../lib/format'

/**
 * Grafik batang nilai dukungan harian.
 *
 * Versi sebelumnya menggambar polyline 14 titik tanpa sumbu dan tanpa hover —
 * hasilnya garis datar yang tidak bisa dibaca. Batang dengan label nilai
 * terpilih lebih jujur untuk data yang mayoritas nol.
 */
export default function RevenueChart({ data, height = 168, compact = false }) {
  const [active, setActive] = useState(null)

  const { max, total } = useMemo(() => {
    const peak = Math.max(...data.map((d) => d.value), 0)
    // Skala dibulatkan ke atas supaya batang tidak pernah menyentuh atap.
    const nice = peak === 0 ? 1 : Math.ceil(peak / 1000) * 1000
    return { max: nice, total: data.reduce((s, d) => s + d.value, 0) }
  }, [data])

  const focus = active == null ? data.length - 1 : active
  const point = data[focus]

  return (
    <div className="w-full">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold text-slate-400">{point?.day ?? '—'}</p>
          <p className="num text-[15px] font-extrabold text-slate-900">{rupiah(point?.value ?? 0)}</p>
        </div>
        <p className="text-[11px] font-medium text-slate-400">
          Total <span className="num font-bold text-slate-600">{rupiah(total, { compact: true })}</span>
        </p>
      </div>

      <div className="flex items-end gap-[3px] sm:gap-1.5" style={{ height }}>
        {data.map((d, i) => {
          const pct = max ? Math.max((d.value / max) * 100, d.value > 0 ? 6 : 2) : 2
          const isFocus = i === focus
          return (
            <button
              key={d.day}
              type="button"
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onBlur={() => setActive(null)}
              title={`${d.day} · ${rupiah(d.value)}`}
              aria-label={`${d.day}: ${rupiah(d.value)}`}
              className="group relative flex h-full flex-1 items-end rounded-t-md outline-none"
            >
              <span
                className={`w-full rounded-t-[5px] transition-all duration-300
                  ${
                    isFocus
                      ? 'bg-gradient-to-t from-jago-600 to-jago-400'
                      : d.value > 0
                        ? 'bg-gradient-to-t from-jago-300 to-jago-200 group-hover:from-jago-500 group-hover:to-jago-300'
                        : 'bg-slate-100 group-hover:bg-slate-200'
                  }`}
                style={{ height: `${pct}%` }}
              />
            </button>
          )
        })}
      </div>

      <div className="mt-2 flex items-end justify-between gap-[3px] sm:gap-1.5">
        {data.map((d, i) => (
          <span
            key={d.day}
            className={`flex-1 text-center text-[9.5px] font-semibold text-slate-400 ${
              compact && i % 3 !== 0 ? 'hidden sm:block' : i % 2 === 1 && compact ? 'hidden sm:block' : ''
            }`}
          >
            {d.day.slice(0, 2)}
          </span>
        ))}
      </div>
    </div>
  )
}
