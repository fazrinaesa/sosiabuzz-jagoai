import { useMemo, useState } from 'react'
import { Search, Trophy, Users, TrendingUp, Heart, Ban, ShieldCheck } from 'lucide-react'
import { useStore } from '../../store/StoreContext'
import { rupiah, timeAgo, numberID } from '../../lib/format'
import Avatar from '../../components/Avatar'

export default function CreatorSupporters() {
  const { donations, topSupporters, blockedSupporters, toggleBlockSupporter } = useStore()
  const [q, setQ] = useState('')

  const supporters = useMemo(() => {
    const map = new Map()
    donations
      .filter((d) => d.status === 'verified')
      .forEach((d) => {
        const key = d.isAnonymous ? 'Anonim' : d.name
        const prev =
          map.get(key) || {
            name: key,
            total: 0,
            count: 0,
            lastAt: d.paidAt ?? d.createdAt,
            lastMessage: d.message,
            isAnonymous: d.isAnonymous,
          }
        map.set(key, {
          ...prev,
          total: prev.total + d.amount,
          count: prev.count + 1,
          lastAt: new Date(d.paidAt ?? d.createdAt) > new Date(prev.lastAt) ? d.paidAt ?? d.createdAt : prev.lastAt,
        })
      })
    return [...map.values()].sort((a, b) => b.total - a.total)
  }, [donations])

  const filtered = supporters.filter((s) => s.name.toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Pendukung</h1>
        <p className="mt-1 text-sm text-slate-500">
          Siapa saja yang paling sering mendukung live-mu.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Total pendukung', value: numberID(supporters.length), icon: Users, tone: 'bg-slate-50 text-slate-900' },
          {
            label: 'Total dukungan',
            value: rupiah(supporters.reduce((s, x) => s + x.total, 0)),
            icon: TrendingUp,
            tone: 'bg-emerald-50 text-emerald-600',
          },
          {
            label: 'Rata-rata per orang',
            value: rupiah(
              supporters.length
                ? Math.round(supporters.reduce((s, x) => s + x.total, 0) / supporters.length)
                : 0,
            ),
            icon: Heart,
            tone: 'bg-sawer-50 text-sawer-600',
          },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="card flex items-center gap-3 p-4">
            <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}>
              <Icon className="h-[18px] w-[18px]" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {label}
              </p>
              <p className="truncate text-lg font-extrabold text-slate-900">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Podium */}
      <div className="grid gap-4 sm:grid-cols-3">
        {topSupporters.slice(0, 3).map((s, i) => (
          <div
            key={s.name}
            className={`card relative overflow-hidden p-5 ${i === 0 ? 'ring-2 ring-sawer-300' : ''}`}
          >
            {i === 0 && (
              <div className="absolute right-3 top-3 text-sawer-400">
                <Trophy className="h-5 w-5" />
              </div>
            )}
            <Avatar name={s.name} size="lg" />
            <p className="mt-3 truncate text-[15px] font-extrabold text-slate-900">{s.name}</p>
            <p className="text-[12px] text-slate-500">{s.count}× dukungan</p>
            <p className="mt-2 text-xl font-extrabold text-jago-700">{rupiah(s.total)}</p>
          </div>
        ))}
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari pendukung…"
          className="input !pl-9"
        />
      </div>

      {/* Table desktop */}
      <div className="card hidden overflow-hidden md:block">
        <div className="overflow-x-auto scroll-slim">
          <table className="w-full min-w-[600px] text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60">
                {['#', 'Pendukung', 'Dukungan', 'Total', 'Terakhir', ''].map((h, i) => (
                  <th
                    key={h || i}
                    className="px-4 py-3 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s, i) => {
                const blocked = blockedSupporters.includes(s.name)
                return (
                  <tr
                    key={s.name}
                    className={`transition hover:bg-slate-50/70 ${blocked ? 'opacity-60' : ''}`}
                  >
                    <td className="w-10 px-4 py-3 text-[12px] font-bold text-slate-400">{i + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={s.name} size="sm" />
                        <div className="min-w-0">
                          <span className="block truncate text-[13px] font-bold text-slate-900">
                            {s.name}
                          </span>
                          {blocked && (
                            <span className="text-[10.5px] font-bold text-rose-600">Diblokir</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[12.5px] text-slate-600">{s.count}×</td>
                    <td className="px-4 py-3 text-[13px] font-extrabold text-slate-900">
                      {rupiah(s.total)}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-slate-500">{timeAgo(s.lastAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => toggleBlockSupporter(s.name)}
                        disabled={s.isAnonymous}
                        title={
                          s.isAnonymous
                            ? 'Pendukung anonim tidak bisa diblokir per nama'
                            : blocked
                              ? 'Buka blokir'
                              : 'Blokir pendukung'
                        }
                        className={`rounded-lg p-2 transition disabled:cursor-not-allowed disabled:opacity-40
                          ${blocked
                            ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-600'}`}
                      >
                        {blocked ? <ShieldCheck className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Card list mobile */}
      <div className="space-y-3 md:hidden">
        {filtered.map((s, i) => {
          const blocked = blockedSupporters.includes(s.name)
          return (
            <div key={s.name} className={`card p-4 ${blocked ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-500">
                    {i + 1}
                  </div>
                  <Avatar name={s.name} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-bold text-slate-900">{s.name}</p>
                    {blocked && <p className="text-[10.5px] font-bold text-rose-600">Diblokir</p>}
                  </div>
                </div>
                <button
                  onClick={() => toggleBlockSupporter(s.name)}
                  disabled={s.isAnonymous}
                  title={
                    s.isAnonymous
                      ? 'Pendukung anonim tidak bisa diblokir per nama'
                      : blocked
                        ? 'Buka blokir'
                        : 'Blokir pendukung'
                  }
                  className={`shrink-0 rounded-lg p-2 transition disabled:cursor-not-allowed disabled:opacity-40
                    ${blocked
                      ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                      : 'bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-600'}`}
                >
                  {blocked ? <ShieldCheck className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                </button>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">Total</p>
                  <p className="text-[13px] font-extrabold text-slate-900">{rupiah(s.total)}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">Dukungan</p>
                  <p className="text-[13px] font-extrabold text-slate-900">{s.count}×</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">Terakhir</p>
                  <p className="text-[12px] font-semibold text-slate-600">{timeAgo(s.lastAt)}</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
