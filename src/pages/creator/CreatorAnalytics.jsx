import { useMemo } from 'react'
import { Download, TrendingUp, Clock, Users, Wallet, BarChart3 } from 'lucide-react'
import { useStore } from '../../store/StoreContext'
import { dailyStats, seriesPeak, seriesTotal } from '../../lib/series'
import { rupiah, numberID, timeAgo } from '../../lib/format'
import RevenueChart from '../../components/RevenueChart'
import Avatar from '../../components/Avatar'

export default function CreatorAnalytics() {
  const { donations } = useStore()

  const byMethod = useMemo(() => {
    const map = new Map()
    donations
      .filter((d) => d.status === 'verified')
      .forEach((d) => {
        const prev = map.get(d.method) || 0
        map.set(d.method, prev + d.amount)
      })
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  }, [donations])

  const byHour = useMemo(() => {
    const buckets = Array.from({ length: 8 }, (_, i) => ({
      label: `${String(i * 3).padStart(2, '0')}:00`,
      value: 0,
    }))
    donations
      .filter((d) => d.status === 'verified')
      .forEach((d) => {
        const h = new Date(d.paidAt ?? d.createdAt).getHours()
        const idx = Math.min(Math.floor(h / 3), 7)
        buckets[idx].value += d.amount
      })
    return buckets
  }, [donations])

  const maxHour = Math.max(...byHour.map((b) => b.value), 1)
  const totalMethod = byMethod.reduce((s, [, v]) => s + v, 0) || 1

  // Deret harian dari donasi nyata. Semua KPI di bawah diturunkan dari sini,
  // jadi angka chart dan kartu ringkasan tidak mungkin berbeda sumber.
  // Satu panggilan menghasilkan deret + jumlah transaksi, jadi chart dan KPI
  // dijamin memakai rentang waktu yang sama persis.
  const { series, count: count14d } = useMemo(() => dailyStats(donations, 14), [donations])
  const total14d = useMemo(() => seriesTotal(series), [series])
  const peak14d = useMemo(() => seriesPeak(series), [series])

  return (
    <div className="space-y-7 animate-fade-up">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-wider text-jago-600">Wawasan</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">Analitik</h1>
          <p className="mt-1 text-sm text-slate-500">Tren dukungan dan perilaku pendukung.</p>
        </div>
        <button className="btn-ghost">
          <Download className="h-4 w-4" /> Unduh laporan
        </button>
      </div>

      {/* KPI di sini sengaja BEDA dari Dashboard: Dashboard menjawab "berapa
          totalnya", Analitik menjawab "bagaimana trennya". Mengulang angka yang
          sama di dua halaman hanya menambah bacaan tanpa menambah informasi. */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total 14 hari', value: rupiah(total14d), icon: TrendingUp, tone: 'bg-jago-50 text-jago-700' },
          { label: 'Rata-rata per hari', value: rupiah(Math.round(total14d / 14)), icon: Clock, tone: 'bg-slate-50 text-slate-700' },
          { label: 'Hari terbaik', value: rupiah(peak14d, { compact: true }), icon: Wallet, tone: 'bg-sawer-50 text-sawer-600' },
          { label: 'Transaksi 14 hari', value: numberID(count14d), icon: Users, tone: 'bg-emerald-50 text-emerald-600' },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="card-gradient p-4 sm:p-5">
            <div className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}>
              <Icon className="h-[18px] w-[18px]" />
            </div>
            <p className="mt-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
            <p className="mt-1 text-lg font-extrabold text-slate-900 sm:text-xl">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card-gradient p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-[16px] font-bold text-slate-900">Nilai dukungan harian</h2>
              <p className="text-[12px] text-slate-500">14 hari terakhir · puncak {rupiah(peak14d, { compact: true })}</p>
            </div>
            <BarChart3 className="h-5 w-5 text-slate-300" />
          </div>
          <RevenueChart data={series} height={220} />
        </div>

        <div className="card-gradient p-5">
          <h2 className="text-[16px] font-bold text-slate-900">Metode pembayaran</h2>
          <p className="mb-5 text-[12px] text-slate-500">Berdasarkan nilai terverifikasi</p>
          <div className="space-y-4">
            {byMethod.map(([method, value]) => {
              const pct = Math.round((value / totalMethod) * 100)
              return (
                <div key={method}>
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-bold text-slate-700">{method}</span>
                    <span className="font-semibold text-slate-500">{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-jago-400 to-jago-600"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">{rupiah(value)}</p>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-gradient p-5">
          <h2 className="text-[16px] font-bold text-slate-900">Jam ramai dukungan</h2>
          <p className="mb-5 text-[12px] text-slate-500">Distribusi per 3 jam</p>
          <div className="flex items-end gap-3">
            {byHour.map((b) => (
              <div key={b.label} className="group flex flex-1 flex-col items-center gap-2">
                <div className="relative flex h-32 w-full items-end overflow-hidden rounded-xl bg-slate-50 px-1">
                  <div
                    className="w-full rounded-t-lg bg-gradient-to-t from-jago-200 to-jago-500 transition-all group-hover:from-jago-300 group-hover:to-jago-600"
                    style={{ height: `${Math.max((b.value / maxHour) * 100, 3)}%` }}
                    title={rupiah(b.value)}
                  />
                </div>
                <span className="text-[10px] font-semibold text-slate-400">{b.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card-gradient overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-[16px] font-bold text-slate-900">Donasi terakhir</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {donations.slice(0, 5).map((d) => (
              <div key={d.id} className="flex items-center gap-3 px-5 py-3 transition hover:bg-slate-50/60">
                <Avatar name={d.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-slate-900">{d.name}</p>
                  <p className="text-[11px] text-slate-400">{timeAgo(d.createdAt)}</p>
                </div>
                <span className="text-[13px] font-extrabold text-slate-900">{rupiah(d.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
