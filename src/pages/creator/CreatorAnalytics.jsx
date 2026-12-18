import { useMemo, useState, useEffect } from 'react'
import {
  Download,
  TrendingUp,
  Clock,
  Users,
  Wallet,
  Sparkles,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react'
import { useStore } from '../../store/StoreContext'
import { api } from '../../lib/api'
import { dailyStats, seriesPeak, seriesTotal } from '../../lib/series'
import { rupiah, numberID, timeAgo } from '../../lib/format'
import RevenueChart from '../../components/RevenueChart'
import Avatar from '../../components/Avatar'

/** Ekspor laporan ringkas sebagai CSV di sisi klien. */
function downloadReport(series) {
  const lines = ['tanggal,nilai']
  series.forEach((d) => lines.push(`${d.day},${d.value}`))
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `laporan-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function CreatorAnalytics() {
  const { donations, apiEnabled } = useStore()
  const [remote, setRemote] = useState(null)

  // Mode API: ambil ringkasan dari backend (sumber data yang sama dengan
  // halaman publik, jadi angka cocok).
  useEffect(() => {
    if (!apiEnabled) return
    api.analytics().then(({ data }) => setRemote(data)).catch(() => {})
  }, [apiEnabled])

  const byMethod = useMemo(() => {
    if (remote?.by_payment_method) {
      return remote.by_payment_method.map((m) => [m.method, m.amount])
    }
    const map = new Map()
    donations
      .filter((d) => d.status === 'verified')
      .forEach((d) => map.set(d.method, (map.get(d.method) || 0) + d.amount))
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  }, [donations, remote])

  const byHour = useMemo(() => {
    // Bucket 3-jam dari data lokal (baik demo maupun API — by_hour backend
    // mengembalikan jumlah transaksi, bukan nilai, jadi kita tetap hitung
    // dari donasi untuk grafik nilai per jam).
    const buckets = Array.from({ length: 8 }, (_, i) => ({
      label: `${String(i * 3).padStart(2, '0')}`,
      value: 0,
    }))
    donations
      .filter((d) => d.status === 'verified')
      .forEach((d) => {
        const h = new Date(d.paidAt ?? d.createdAt).getHours()
        buckets[Math.min(Math.floor(h / 3), 7)].value += d.amount
      })
    return buckets
  }, [donations])

  const maxHour = Math.max(...byHour.map((b) => b.value), 1)
  const totalMethod = byMethod.reduce((s, [, v]) => s + v, 0) || 1
  const peakHour = byHour.reduce((a, b) => (b.value > a.value ? b : a), byHour[0])

  // Deret harian dari donasi nyata. Semua KPI diturunkan dari sini, jadi angka
  // chart dan kartu ringkasan tidak mungkin berbeda sumber.
  const { series, count: count14d } = useMemo(() => dailyStats(donations, 14), [donations])
  const total14d = useMemo(
    () => (remote?.total_earnings != null ? remote.total_earnings : seriesTotal(series)),
    [series, remote],
  )
  const peak14d = useMemo(() => seriesPeak(series), [series])
  const avg14d = remote?.average_transaction ?? Math.round(total14d / 14)
  const countApi = remote?.total_transactions ?? count14d

  // Bandingkan 7 hari terakhir dengan 7 hari sebelumnya untuk arah tren.
  const thisWeek = series.slice(7).reduce((s, d) => s + d.value, 0)
  const lastWeek = series.slice(0, 7).reduce((s, d) => s + d.value, 0)
  const delta = lastWeek ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : thisWeek ? 100 : 0
  const deltaUp = delta >= 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-slate-900">Analitik</h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Tren dukungan dan perilaku pendukung.
          </p>
        </div>
        <button onClick={() => downloadReport(series)} className="btn-ghost">
          <Download className="h-4 w-4" /> Unduh laporan
        </button>
      </div>

      {/* KPI sengaja BEDA dari Dashboard: Dashboard menjawab "berapa totalnya",
          Analitik menjawab "bagaimana trennya". */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total 14 hari', value: rupiah(total14d), icon: TrendingUp, tone: 'bg-jago-50 text-jago-700', delta },
          { label: 'Rata-rata per hari', value: rupiah(avg14d), icon: Clock, tone: 'bg-slate-100 text-slate-600' },
          { label: 'Hari terbaik', value: rupiah(peak14d, { compact: true }), icon: Wallet, tone: 'bg-sawer-50 text-sawer-600' },
          { label: 'Transaksi 14 hari', value: numberID(countApi), icon: Users, tone: 'bg-emerald-50 text-emerald-600' },
        ].map(({ label, value, icon: Icon, tone, delta: d }) => (
          <div key={label} className="card p-4">
            <div className="flex items-center justify-between">
              <span className={`grid h-9 w-9 place-items-center rounded-xl ${tone}`}>
                <Icon className="h-[17px] w-[17px]" />
              </span>
              {d != null && (
                <span
                  className={`flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    deltaUp ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                  }`}
                >
                  {deltaUp ? (
                    <ArrowUpRight className="h-3 w-3" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3" />
                  )}
                  {Math.abs(d)}%
                </span>
              )}
            </div>
            <p className="eyebrow mt-3">{label}</p>
            <p className="num mt-0.5 text-[20px] font-extrabold text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      {/* Insight otomatis */}
      <div className="card flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3.5">
        <span className="flex items-center gap-2 text-[12.5px] font-bold text-slate-900">
          <Sparkles className="h-4 w-4 text-sawer-500" /> Ringkasan
        </span>
        <span className="text-[12.5px] text-slate-600">
          Minggu ini{' '}
          <b className="num text-slate-900">{rupiah(thisWeek, { compact: true })}</b>{' '}
          {deltaUp ? 'naik' : 'turun'}{' '}
          <b className={deltaUp ? 'text-emerald-600' : 'text-rose-600'}>{Math.abs(delta)}%</b> dari
          minggu sebelumnya.
        </span>
        {peakHour.value > 0 && (
          <span className="text-[12.5px] text-slate-600">
            Jam paling ramai sekitar{' '}
            <b className="text-slate-900">
              {peakHour.label}.00–{String(Number(peakHour.label) + 3).padStart(2, '0')}.00
            </b>
            .
          </span>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="panel lg:col-span-2">
          <div className="panel-head">
            <div>
              <h2 className="text-[15px] font-bold text-slate-900">Nilai dukungan harian</h2>
              <p className="text-[12px] text-slate-500">
                14 hari terakhir · puncak {rupiah(peak14d, { compact: true })}
              </p>
            </div>
            <BarChart3 className="h-5 w-5 text-slate-300" />
          </div>
          <div className="p-5">
            <RevenueChart data={series} height={200} compact />
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2 className="text-[15px] font-bold text-slate-900">Metode pembayaran</h2>
              <p className="text-[12px] text-slate-500">Berdasarkan nilai terverifikasi</p>
            </div>
          </div>
          <div className="space-y-4 p-5">
            {byMethod.length === 0 && (
              <p className="text-[12px] text-slate-500">Belum ada data pembayaran.</p>
            )}
            {byMethod.map(([method, value], i) => {
              const pct = Math.round((value / totalMethod) * 100)
              const colors = ['from-jago-400 to-jago-600', 'from-sawer-300 to-sawer-500', 'from-emerald-400 to-emerald-600', 'from-violet-400 to-violet-600']
              return (
                <div key={method}>
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-bold text-slate-700">{method}</span>
                    <span className="num font-semibold text-slate-500">{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${colors[i % colors.length]}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="num mt-1 text-[11px] text-slate-400">{rupiah(value)}</p>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2 className="text-[15px] font-bold text-slate-900">Jam ramai dukungan</h2>
              <p className="text-[12px] text-slate-500">Distribusi per 3 jam</p>
            </div>
          </div>
          <div className="p-5">
            <div className="flex items-end gap-2">
              {byHour.map((b) => (
                <div key={b.label} className="group flex flex-1 flex-col items-center gap-2">
                  <span className="num text-[10px] font-bold text-slate-400 opacity-0 transition group-hover:opacity-100">
                    {rupiah(b.value, { compact: true })}
                  </span>
                  <div className="flex h-28 w-full items-end overflow-hidden rounded-lg bg-slate-50 px-1">
                    <div
                      className="w-full rounded-t-md bg-gradient-to-t from-jago-300 to-jago-500 transition-all group-hover:from-jago-400 group-hover:to-jago-600"
                      style={{ height: `${Math.max((b.value / maxHour) * 100, 4)}%` }}
                      title={rupiah(b.value)}
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-slate-400">{b.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2 className="text-[15px] font-bold text-slate-900">Donasi terakhir</h2>
          </div>
          <ul className="divide-y divide-slate-100">
            {donations.slice(0, 5).map((d) => (
              <li key={d.id} className="flex items-center gap-3 px-5 py-3 transition hover:bg-slate-50/70">
                <Avatar name={d.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-slate-900">{d.name}</p>
                  <p className="text-[11px] text-slate-400">{timeAgo(d.createdAt)}</p>
                </div>
                <span className="num text-[13px] font-extrabold text-slate-900">
                  {rupiah(d.amount)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
