import { useMemo, useState } from 'react'
import { Search, Trophy, Users, TrendingUp, Heart, Ban, ShieldCheck, Crown, Repeat } from 'lucide-react'
import { useStore } from '../../store/StoreContext'
import { rupiah, timeAgo, numberID, percent } from '../../lib/format'
import Avatar from '../../components/Avatar'

export default function CreatorSupporters() {
  const { donations, blockedSupporters, toggleBlockSupporter } = useStore()
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('total')

  const supporters = useMemo(() => {
    const map = new Map()
    donations
      .filter((d) => d.status === 'verified')
      .forEach((d) => {
        const key = d.isAnonymous ? 'Anonim' : d.name
        const prev = map.get(key) || {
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
          lastAt:
            new Date(d.paidAt ?? d.createdAt) > new Date(prev.lastAt)
              ? d.paidAt ?? d.createdAt
              : prev.lastAt,
        })
      })
    return [...map.values()]
  }, [donations])

  const ranked = useMemo(() => {
    const list = [...supporters]
    if (sort === 'count') list.sort((a, b) => b.count - a.count || b.total - a.total)
    else if (sort === 'recent') list.sort((a, b) => new Date(b.lastAt) - new Date(a.lastAt))
    else list.sort((a, b) => b.total - a.total)
    return list
  }, [supporters, sort])

  const filtered = ranked.filter((s) => s.name.toLowerCase().includes(q.toLowerCase()))
  const topTotal = ranked[0]?.total || 1
  const totalSupport = supporters.reduce((s, x) => s + x.total, 0)
  const avgSupport = supporters.length ? Math.round(totalSupport / supporters.length) : 0
  const repeat = supporters.filter((s) => s.count > 1).length
  const podium = ranked.slice(0, 3)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-[26px] font-extrabold tracking-tight text-slate-900">Pendukung</h1>
        <p className="mt-1 text-[13px] text-slate-500">
          Siapa saja yang paling sering mendukung live-mu.
        </p>
      </div>

      {/* Ringkasan */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total pendukung', value: numberID(supporters.length), icon: Users, tone: 'bg-jago-50 text-jago-700' },
          { label: 'Total dukungan', value: rupiah(totalSupport), icon: TrendingUp, tone: 'bg-emerald-50 text-emerald-600' },
          { label: 'Rata-rata per orang', value: rupiah(avgSupport), icon: Heart, tone: 'bg-sawer-50 text-sawer-600' },
          { label: 'Dukung lebih dari sekali', value: numberID(repeat), icon: Repeat, tone: 'bg-violet-50 text-violet-600' },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="card flex items-center gap-3 p-4">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}>
              <Icon className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <p className="eyebrow">{label}</p>
              <p className="num truncate text-[17px] font-extrabold text-slate-900">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Podium */}
      {podium.length > 0 && (
        <div className="grid items-end gap-4 sm:grid-cols-3">
          {podium.map((s, i) => {
            const styles = [
              {
                card: 'bg-gradient-to-b from-sawer-50 via-white to-white ring-2 ring-sawer-300/70',
                icon: 'text-sawer-500',
                bar: 'from-sawer-300 to-sawer-500',
                order: 'sm:order-2',
                pad: 'sm:pb-7 sm:pt-7',
              },
              {
                card: 'bg-gradient-to-b from-slate-100 via-white to-white ring-1 ring-slate-200',
                icon: 'text-slate-400',
                bar: 'from-slate-300 to-slate-400',
                order: 'sm:order-1',
                pad: 'sm:pb-5 sm:pt-5',
              },
              {
                card: 'bg-gradient-to-b from-orange-50 via-white to-white ring-1 ring-orange-200/80',
                icon: 'text-orange-400',
                bar: 'from-orange-300 to-orange-400',
                order: 'sm:order-3',
                pad: 'sm:pb-4 sm:pt-4',
              },
            ][i]

            return (
              <div
                key={s.name}
                className={`relative overflow-hidden rounded-[var(--radius-card)] p-5 text-center shadow-soft ${styles.card} ${styles.order} ${styles.pad}`}
              >
                <div className={`absolute right-3 top-3 ${styles.icon}`}>
                  {i === 0 ? <Crown className="h-6 w-6" /> : <Trophy className="h-5 w-5" />}
                </div>
                <div className="mx-auto w-fit">
                  <Avatar name={s.name} size="xl" ring />
                </div>
                <p className="mt-3 truncate text-[15px] font-extrabold text-slate-900">{s.name}</p>
                <p className="text-[12px] text-slate-500">{s.count}× dukungan</p>
                <p className="num mt-2 text-[22px] font-extrabold text-slate-900">{rupiah(s.total)}</p>
                <div className={`absolute inset-x-0 bottom-0 h-1.5 bg-gradient-to-r ${styles.bar}`} />
              </div>
            )
          })}
        </div>
      )}

      {/* Kontrol */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari pendukung…"
            className="input !py-2 !pl-9 !text-[13px]"
          />
        </div>

        <div className="flex gap-1 rounded-full bg-white p-1 ring-1 ring-slate-200">
          {[
            { id: 'total', label: 'Terbesar' },
            { id: 'count', label: 'Paling sering' },
            { id: 'recent', label: 'Terbaru' },
          ].map((o) => (
            <button
              key={o.id}
              onClick={() => setSort(o.id)}
              className={`rounded-full px-3 py-1 text-[12px] font-bold transition ${
                sort === o.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table desktop */}
      <div className="panel hidden md:block">
        <div className="overflow-x-auto scroll-slim">
          <table className="w-full min-w-[680px] text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80">
                {['#', 'Pendukung', 'Kontribusi', 'Dukungan', 'Total', 'Terakhir', ''].map((h, i) => (
                  <th
                    key={h || i}
                    className="px-4 py-2.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400"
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
                  <tr key={s.name} className={`transition hover:bg-slate-50/70 ${blocked ? 'opacity-60' : ''}`}>
                    <td className="w-10 px-4 py-3">
                      <span
                        className={`grid h-6 w-6 place-items-center rounded-lg text-[11px] font-extrabold ${
                          i === 0 ? 'bg-sawer-400 text-jago-950' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {i + 1}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={s.name} size="sm" />
                        <div className="min-w-0">
                          <span className="block truncate text-[13px] font-bold text-slate-900">
                            {s.name}
                          </span>
                          {blocked && (
                            <span className="text-[10px] font-bold text-rose-600">Diblokir</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="w-[150px] px-4 py-3">
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-jago-400 to-jago-600"
                          style={{ width: `${Math.max(percent(s.total, topTotal), 3)}%` }}
                        />
                      </div>
                      <p className="mt-1 text-[10.5px] font-semibold text-slate-400">
                        {percent(s.total, topTotal)}% dari teratas
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[12.5px] text-slate-600">{s.count}×</td>
                    <td className="num px-4 py-3 text-[13px] font-extrabold text-slate-900">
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
                        className={`grid h-8 w-8 place-items-center rounded-lg transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          blocked
                            ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-600'
                        }`}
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
            <article key={s.name} className={`card p-4 ${blocked ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[11px] font-extrabold ${
                      i === 0 ? 'bg-sawer-400 text-jago-950' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {i + 1}
                  </span>
                  <Avatar name={s.name} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-bold text-slate-900">{s.name}</p>
                    {blocked && <p className="text-[10px] font-bold text-rose-600">Diblokir</p>}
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
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    blocked
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {blocked ? <ShieldCheck className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                </button>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
                <div>
                  <p className="eyebrow">Total</p>
                  <p className="num text-[13px] font-extrabold text-slate-900">{rupiah(s.total)}</p>
                </div>
                <div>
                  <p className="eyebrow">Dukungan</p>
                  <p className="num text-[13px] font-extrabold text-slate-900">{s.count}×</p>
                </div>
                <div>
                  <p className="eyebrow">Terakhir</p>
                  <p className="text-[12px] font-semibold text-slate-600">{timeAgo(s.lastAt)}</p>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="panel px-5 py-14 text-center">
          <Users className="mx-auto h-7 w-7 text-slate-300" />
          <p className="mt-3 text-[14px] font-bold text-slate-900">Belum ada pendukung</p>
          <p className="mt-1 text-[12px] text-slate-500">
            Dukungan terverifikasi akan muncul di sini.
          </p>
        </div>
      )}
    </div>
  )
}
