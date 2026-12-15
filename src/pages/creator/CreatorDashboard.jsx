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
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useStore } from '../../store/StoreContext'
import { dailySeries } from '../../lib/series'
import { rupiah, timeAgo, numberID } from '../../lib/format'
import Avatar from '../../components/Avatar'
import StatusBadge from '../../components/StatusBadge'
import RevenueChart from '../../components/RevenueChart'

function StatCard({ label, value, sub, icon: Icon, trend, tone = 'slate' }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700',
    jago: 'bg-slate-900 text-white',
  }
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${tones[tone]}`}>
          <Icon className="h-[18px] w-[18px]" />
        </div>
        {trend != null && (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
            <ArrowUpRight className="h-3 w-3" />
            {trend}%
          </span>
        )}
      </div>
      <p className="mt-4 text-[12px] font-medium text-slate-500">{label}</p>
      <p className="mt-0.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{value}</p>
      <p className="mt-1 text-[12px] text-slate-500">{sub}</p>
    </div>
  )
}

export default function CreatorDashboard() {
  const { donations, stats, creator, topSupporters, verify, reject } = useStore()
  const [copied, setCopied] = useState(false)

  const reviewQueue = donations.filter((d) => d.status === 'review')
  const recent = donations.slice(0, 5)
  const series = useMemo(() => dailySeries(donations, 14), [donations])
  const overlayUrl = `${window.location.origin}/overlay/${creator.handle}`
  const goalPct = creator.goal.target
    ? Math.min((creator.goal.current / creator.goal.target) * 100, 100)
    : 0

  const copyOverlay = async () => {
    try {
      await navigator.clipboard.writeText(overlayUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Halo, {creator.displayName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Ringkasan aktivitas dan dukungan masuk.
          </p>
        </div>
        {creator.isLive && (
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-[12px] font-semibold text-red-600">
            <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
            LIVE · {numberID(creator.liveViewers ?? 0)} penonton
          </span>
        )}
      </div>

      {/* Overlay quick access */}
      <div className="surface flex flex-wrap items-center gap-4 p-4">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-900 text-white">
          <Radio className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-slate-900">Overlay OBS siap dipakai</p>
          <p className="truncate text-[12px] text-slate-500">
            Tempel sebagai Browser Source di OBS atau TikTok LIVE Studio.
          </p>
        </div>
        <button onClick={copyOverlay} className="btn-ghost shrink-0 !text-[12px]">
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Tersalin' : 'Salin URL'}
        </button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total dukungan"
          value={rupiah(stats.total)}
          sub={`${stats.count} transaksi terverifikasi`}
          icon={Wallet}
          trend={12}
        />
        <StatCard
          label="Hari ini"
          value={rupiah(stats.todayTotal)}
          sub={`${stats.todayCount} dukungan masuk`}
          icon={TrendingUp}
          trend={8}
        />
        <StatCard
          label="Rata-rata"
          value={rupiah(stats.avg)}
          sub={`Terbesar ${rupiah(stats.largest, { compact: true })}`}
          icon={TrendingUp}
        />
        <StatCard
          label="Pendukung unik"
          value={numberID(stats.uniqueSupporters)}
          sub={`${stats.pendingCount} perlu verifikasi`}
          icon={Users}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Chart + recent */}
        <div className="space-y-6 xl:col-span-2">
          <div className="card p-5">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-[15px] font-semibold text-slate-900">Nilai dukungan</h2>
                <p className="text-[12px] text-slate-500">14 hari terakhir</p>
              </div>
              <Link to="/kreator/analitik" className="btn-soft !py-1.5 !text-[12px]">
                Detail
              </Link>
            </div>
            <RevenueChart data={series} />
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-[15px] font-semibold text-slate-900">Donasi terbaru</h2>
              <Link to="/kreator/donasi" className="flex items-center gap-1 text-[12px] font-medium text-slate-500 hover:text-slate-900">
                Lihat semua <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {recent.map((d) => (
                <div key={d.id} className="flex items-center gap-3 px-5 py-3.5">
                  <Avatar name={d.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[13px] font-semibold text-slate-900">{d.name}</p>
                      <span className="shrink-0 text-[11px] text-slate-400">{timeAgo(d.createdAt)}</span>
                    </div>
                    <p className="truncate text-[12px] text-slate-500">{d.message}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-[13px] font-semibold text-slate-900">{rupiah(d.amount)}</span>
                    <StatusBadge status={d.status} className="hidden sm:inline-flex" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Verification queue */}
          <div className="card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
              <ShieldCheck className="h-4 w-4 text-slate-700" />
              <h2 className="text-[15px] font-semibold text-slate-900">Perlu verifikasi</h2>
              {reviewQueue.length > 0 && (
                <span className="ml-auto rounded-full bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
                  {reviewQueue.length}
                </span>
              )}
            </div>

            {reviewQueue.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-slate-100">
                  <Check className="h-5 w-5 text-slate-600" />
                </div>
                <p className="mt-3 text-[13px] font-semibold text-slate-900">Semua beres</p>
                <p className="mt-1 text-[12px] text-slate-500">Tidak ada pembayaran yang menunggu verifikasi.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {reviewQueue.map((d) => (
                  <div key={d.id} className="px-5 py-4">
                    <div className="flex items-start gap-3">
                      <Avatar name={d.name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-semibold text-slate-900">
                          {d.name} · {rupiah(d.amount)}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[12px] text-slate-500">“{d.message}”</p>
                        <p className="mt-1 text-[11px] text-slate-400">{d.method} · {timeAgo(d.createdAt)}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => verify(d.id)} className="btn-primary flex-1 !py-2 !text-[12px]">
                        <Check className="h-3.5 w-3.5" /> Verifikasi
                      </button>
                      <button onClick={() => reject(d.id)} className="btn-ghost !py-2 !text-[12px]">
                        <X className="h-3.5 w-3.5" /> Tolak
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top supporters */}
          <div className="card overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-[15px] font-semibold text-slate-900">Top pendukung</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {topSupporters.map((s, i) => (
                <div key={s.name} className="flex items-center gap-3 px-5 py-3">
                  <span
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-[11px] font-bold
                      ${i === 0 ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500'}`}
                  >
                    {i + 1}
                  </span>
                  <Avatar name={s.name} size="xs" />
                  <p className="min-w-0 flex-1 truncate text-[13px] font-medium text-slate-900">{s.name}</p>
                  <span className="shrink-0 text-[12px] font-semibold text-slate-900">
                    {rupiah(s.total, { compact: true })}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Goal */}
          <div className="card p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Target dukungan</p>
            <p className="mt-1 text-[14px] font-semibold text-slate-900">{creator.goal.title}</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-slate-900" style={{ width: `${goalPct}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-[11px] font-medium">
              <span className="text-slate-900">{rupiah(creator.goal.current, { compact: true })}</span>
              <span className="text-slate-500">dari {rupiah(creator.goal.target, { compact: true })}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
