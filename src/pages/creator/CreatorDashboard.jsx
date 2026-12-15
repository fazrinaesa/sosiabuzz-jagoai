import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Wallet,
  TrendingUp,
  Users,
  ShieldCheck,
  X,
  Radio,
  Copy,
  Check,
  ChevronRight,
  Target,
  Clock,
  Sparkles,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useStore } from '../../store/StoreContext'
import { dailySeries } from '../../lib/series'
import { rupiah, timeAgo, numberID, percent } from '../../lib/format'
import Avatar from '../../components/Avatar'
import StatusBadge from '../../components/StatusBadge'
import RevenueChart from '../../components/RevenueChart'

export default function CreatorDashboard() {
  const { donations, stats, creator, topSupporters, verify, reject, balance } = useStore()
  const [copied, setCopied] = useState(false)

  const reviewQueue = donations.filter((d) => d.status === 'review')
  const recent = donations.slice(0, 5)
  const series = useMemo(() => dailySeries(donations, 14), [donations])
  const overlayUrl = `${window.location.origin}/overlay/${creator.handle}`

  const goal = creator.goal ?? { title: '', target: 0, current: 0 }
  const collected = donations
    .filter((d) => d.status === 'verified')
    .reduce((s, d) => s + d.amount, 0)
  const goalPct = goal.target ? Math.min(percent(collected, goal.target), 100) : 0

  const copyOverlay = async () => {
    try {
      await navigator.clipboard.writeText(overlayUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard diblokir browser — tombol tetap aman diklik */
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-slate-900 sm:text-[30px]">
            Halo, {creator.displayName}
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Ini ringkasan dukungan dan aktivitas live-mu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {creator.isLive && (
            <span className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-[12px] font-bold text-red-600">
              <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
              LIVE · {numberID(creator.liveViewers ?? 0)}
            </span>
          )}
          <button onClick={copyOverlay} className="btn-ghost btn-xs">
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? 'URL tersalin' : 'Salin URL overlay'}
          </button>
        </div>
      </div>

      {/* Bento: hero saldo + 3 metrik pendukung */}
      <div className="grid gap-4 xl:grid-cols-3">
        <Link
          to="/kreator/saldo"
          className="panel-dark group p-5 transition hover:-translate-y-0.5 sm:p-6 xl:col-span-1"
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-sawer-400/20 blur-2xl" />

          <div className="relative flex items-center justify-between">
            <span className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider text-white/70">
              <Wallet className="h-4 w-4" /> Saldo tersedia
            </span>
            <ArrowUpRight className="h-4 w-4 text-white/50 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>

          <p className="num relative mt-4 text-[34px] font-extrabold leading-none tracking-tight sm:text-[40px]">
            {rupiah(balance.available)}
          </p>

          <div className="relative mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-white/70">
            <span>
              Total penghasilan{' '}
              <b className="num font-bold text-white">{rupiah(balance.earned, { compact: true })}</b>
            </span>
            <span>
              Sudah dicairkan{' '}
              <b className="num font-bold text-white">{rupiah(balance.totalWithdrawn, { compact: true })}</b>
            </span>
          </div>

          <div className="relative mt-5 inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-[12px] font-bold text-white backdrop-blur-sm transition group-hover:bg-white/25">
            Cairkan dana <ChevronRight className="h-3.5 w-3.5" />
          </div>
        </Link>

        <div className="grid gap-4 sm:grid-cols-2 xl:col-span-2">
          <div className="card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-jago-50 text-jago-700">
                <TrendingUp className="h-[19px] w-[19px]" />
              </span>
              <span className="chip bg-emerald-50 text-emerald-600">Hari ini</span>
            </div>
            <p className="eyebrow mt-4">Dukungan hari ini</p>
            <p className="num mt-1 text-[26px] font-extrabold tracking-tight text-slate-900">
              {rupiah(stats.todayTotal)}
            </p>
            <p className="mt-1 text-[12px] text-slate-500">{stats.todayCount} transaksi masuk</p>
          </div>

          <div className="card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-sawer-50 text-sawer-600">
                <Target className="h-[19px] w-[19px]" />
              </span>
              <span className="chip bg-slate-100 text-slate-500">14 hari</span>
            </div>
            <p className="eyebrow mt-4">Rata-rata per dukungan</p>
            <p className="num mt-1 text-[26px] font-extrabold tracking-tight text-slate-900">
              {rupiah(stats.avg)}
            </p>
            <p className="mt-1 text-[12px] text-slate-500">
              Terbesar <span className="num font-semibold text-slate-700">{rupiah(stats.largest, { compact: true })}</span>
            </p>
          </div>

          <div className="card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                <Users className="h-[19px] w-[19px]" />
              </span>
              <span className="chip bg-slate-100 text-slate-500">Total</span>
            </div>
            <p className="eyebrow mt-4">Total dukungan</p>
            <p className="num mt-1 text-[26px] font-extrabold tracking-tight text-slate-900">
              {rupiah(stats.total)}
            </p>
            <p className="mt-1 text-[12px] text-slate-500">{stats.count} transaksi terverifikasi</p>
          </div>

          <div className="card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-600">
                <Users className="h-[19px] w-[19px]" />
              </span>
              <span className="chip bg-slate-100 text-slate-500">Unik</span>
            </div>
            <p className="eyebrow mt-4">Pendukung unik</p>
            <p className="num mt-1 text-[26px] font-extrabold tracking-tight text-slate-900">
              {numberID(stats.uniqueSupporters)}
            </p>
            <p className="mt-1 text-[12px] text-slate-500">
              {stats.pendingCount} menunggu verifikasi
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        {/* Kiri: grafik + donasi terbaru */}
        <div className="space-y-5 xl:col-span-2">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2 className="text-[15px] font-bold text-slate-900">Tren dukungan</h2>
                <p className="text-[12px] text-slate-500">14 hari terakhir</p>
              </div>
              <Link to="/kreator/analitik" className="btn-ghost btn-xs">
                Analitik lengkap
              </Link>
            </div>
            <div className="p-5">
              <RevenueChart data={series} height={168} compact />
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="text-[15px] font-bold text-slate-900">Donasi terbaru</h2>
              <Link
                to="/kreator/donasi"
                className="flex items-center gap-1 text-[12px] font-bold text-jago-600 hover:text-jago-700"
              >
                Lihat semua <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {recent.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <p className="text-[13px] font-bold text-slate-700">Belum ada donasi</p>
                <p className="mt-1 text-[12px] text-slate-500">
                  Bagikan halaman donasi ke penonton untuk mulai menerima dukungan.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recent.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center gap-3 px-5 py-3 transition hover:bg-slate-50/70"
                  >
                    <Avatar name={d.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-bold text-slate-900">{d.name}</p>
                      <p className="truncate text-[12px] text-slate-500">{d.message}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="num text-[13px] font-extrabold text-slate-900">
                        {rupiah(d.amount)}
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="text-[10.5px] text-slate-400">{timeAgo(d.createdAt)}</span>
                        <StatusBadge status={d.status} className="hidden sm:inline-flex" />
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Kanan: antrean verifikasi, top pendukung, target */}
        <div className="space-y-5">
          <section className="panel">
            <div className="panel-head">
              <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-jago-600" /> Perlu verifikasi
              </h2>
              {reviewQueue.length > 0 && (
                <span className="rounded-full bg-sawer-400 px-2 py-0.5 text-[11px] font-extrabold text-jago-950">
                  {reviewQueue.length}
                </span>
              )}
            </div>

            {reviewQueue.length === 0 ? (
              <div className="flex items-center gap-3 px-5 py-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Check className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[13px] font-bold text-slate-900">Semua beres</p>
                  <p className="text-[12px] text-slate-500">Tidak ada pembayaran yang menunggu.</p>
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {reviewQueue.slice(0, 3).map((d) => (
                  <li key={d.id} className="px-5 py-3.5">
                    <div className="flex items-start gap-2.5">
                      <Avatar name={d.name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-bold text-slate-900">
                          {d.name} · <span className="num">{rupiah(d.amount)}</span>
                        </p>
                        <p className="line-clamp-2 text-[12px] text-slate-500">“{d.message}”</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {d.method} · {timeAgo(d.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2.5 flex gap-2">
                      <button
                        onClick={() => verify(d.id)}
                        className="btn-primary btn-xs flex-1"
                      >
                        <Check className="h-3.5 w-3.5" /> Verifikasi
                      </button>
                      <button onClick={() => reject(d.id)} className="btn-ghost btn-xs">
                        <X className="h-3.5 w-3.5" /> Tolak
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="text-[15px] font-bold text-slate-900">Pendukung teratas</h2>
              <Link
                to="/kreator/pendukung"
                className="text-[12px] font-bold text-jago-600 hover:text-jago-700"
              >
                Semua
              </Link>
            </div>
            <ul className="divide-y divide-slate-100">
              {topSupporters.slice(0, 4).map((s, i) => (
                <li key={s.name} className="flex items-center gap-3 px-5 py-2.5">
                  <span
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg text-[11px] font-extrabold ${
                      i === 0
                        ? 'bg-sawer-400 text-jago-950'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {i + 1}
                  </span>
                  <Avatar name={s.name} size="xs" />
                  <p className="min-w-0 flex-1 truncate text-[13px] font-semibold text-slate-900">
                    {s.name}
                  </p>
                  <span className="num shrink-0 text-[12px] font-extrabold text-slate-900">
                    {rupiah(s.total, { compact: true })}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel-gold p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-jago-950/60">
                Target dukungan
              </span>
              <Sparkles className="h-4 w-4 text-jago-950/50" />
            </div>
            <p className="mt-1 text-[15px] font-extrabold text-jago-950">{goal.title || 'Belum ada target'}</p>

            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-jago-950/10">
              <div
                className="h-full rounded-full bg-jago-950/80 transition-all"
                style={{ width: `${goalPct}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[12px] font-bold text-jago-950/80">
              <span className="num">{rupiah(collected, { compact: true })}</span>
              <span className="num">
                {goal.target ? `${goalPct}% dari ${rupiah(goal.target, { compact: true })}` : 'disembunyikan'}
              </span>
            </div>

            <Link
              to="/kreator/target"
              className="mt-4 inline-flex items-center gap-1 text-[12px] font-extrabold text-jago-950 underline-offset-2 hover:underline"
            >
              Atur target <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </section>

          <div className="card p-4">
            <p className="flex items-center gap-2 text-[12.5px] font-bold text-slate-900">
              <Clock className="h-4 w-4 text-jago-600" /> Overlay siap dipakai
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-slate-500">
              Tempel URL sebagai Browser Source di OBS atau TikTok LIVE Studio.
            </p>
            <div className="mt-3 flex gap-2">
              <button onClick={copyOverlay} className="btn-soft btn-xs flex-1">
                <Copy className="h-3.5 w-3.5" /> Salin URL
              </button>
              <Link to="/kreator/overlay" className="btn-ghost btn-xs flex-1">
                <Radio className="h-3.5 w-3.5" /> Pratinjau
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
