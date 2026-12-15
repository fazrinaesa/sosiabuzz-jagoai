import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  Clock,
  TrendingUp,
  Users,
  ShieldCheck,
  X,
  Radio,
  Copy,
  Check,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useStore } from '../../store/StoreContext'
import { dailySeries } from '../../lib/series'
import { rupiah, timeAgo, numberID } from '../../lib/format'
import Avatar from '../../components/Avatar'
import StatusBadge from '../../components/StatusBadge'
import RevenueChart from '../../components/RevenueChart'

function StatCard({ label, value, sub, icon: Icon, trend, tone = 'jago', className }) {
  const tones = {
    jago: 'bg-jago-50 text-jago-600',
    sawer: 'bg-sawer-50 text-sawer-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    slate: 'bg-slate-100 text-slate-600',
  }
  return (
    <div className={`card p-4 sm:p-5 ${className ?? ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${tones[tone]}`}>
          <Icon className="h-[18px] w-[18px]" />
        </div>
        {trend != null && (
          <span
            className={`flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold
              ${trend >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}
          >
            {trend >= 0 ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3" />
            )}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      <p className="mt-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
        {label}
      </p>
      <p className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">{value}</p>
      <p className="mt-1 text-[12px] text-slate-500">{sub}</p>
    </div>
  )
}

export default function CreatorDashboard() {
  const { donations, stats, creator, topSupporters, verify, reject } = useStore()
  const [copied, setCopied] = useState(false)

  const reviewQueue = donations.filter((d) => d.status === 'review')
  const recent = donations.slice(0, 6)
  const series = useMemo(() => dailySeries(donations, 14), [donations])
  const overlayUrl = `${window.location.origin}/overlay/${creator.handle}`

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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Halo, {creator.displayName} 👋
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Ringkasan dukungan masuk hari ini.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {creator.isLive && (
            <span className="flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-[12px] font-bold text-red-600">
              <span className="h-2 w-2 animate-pulse-ring rounded-full bg-live" />
              LIVE · {numberID(creator.liveViewers ?? 0)} penonton
            </span>
          )}
        </div>
      </div>

      {/* Overlay quick access */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-jago-200 bg-gradient-to-r from-jago-50 to-white p-4">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-jago-600 text-white">
          <Radio className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-extrabold text-slate-900">
            Overlay OBS siap dipakai
          </p>
          <p className="truncate text-[12px] text-slate-500">
            Tempel URL ini sebagai <b>Browser Source</b> di OBS / TikTok LIVE Studio.
          </p>
        </div>
        <button onClick={copyOverlay} className="btn-ghost shrink-0">
          {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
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
          tone="jago"
        />
        <StatCard
          label="Hari ini"
          value={rupiah(stats.todayTotal)}
          sub={`${stats.todayCount} dukungan masuk`}
          icon={TrendingUp}
          trend={8}
          tone="emerald"
        />
        <StatCard
          label="Rata-rata"
          value={rupiah(stats.avg)}
          sub={`Terbesar ${rupiah(stats.largest, { compact: true })}`}
          icon={Clock}
          tone="sawer"
        />
        <StatCard
          label="Pendukung unik"
          value={numberID(stats.uniqueSupporters)}
          sub={`${stats.pendingCount} perlu verifikasi`}
          icon={Users}
          tone="slate"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Chart + recent */}
        <div className="space-y-6 xl:col-span-2">
          <div className="card p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">Nilai dukungan</h2>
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
              <h2 className="text-sm font-extrabold text-slate-900">Donasi terbaru</h2>
              <Link
                to="/kreator/donasi"
                className="text-[12px] font-bold text-jago-600 hover:text-jago-700"
              >
                Lihat semua →
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {recent.map((d) => (
                <div key={d.id} className="flex items-center gap-3 px-5 py-3.5">
                  <Avatar name={d.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[13px] font-bold text-slate-900">{d.name}</p>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {timeAgo(d.createdAt)}
                      </span>
                    </div>
                    <p className="truncate text-[12px] text-slate-500">{d.message}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-[13px] font-extrabold text-slate-900">
                      {rupiah(d.amount)}
                    </span>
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
              <ShieldCheck className="h-4 w-4 text-sawer-500" />
              <h2 className="text-sm font-extrabold text-slate-900">Perlu verifikasi</h2>
              {reviewQueue.length > 0 && (
                <span className="ml-auto rounded-full bg-sawer-100 px-2 py-0.5 text-[11px] font-extrabold text-sawer-600">
                  {reviewQueue.length}
                </span>
              )}
            </div>

            {reviewQueue.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-emerald-50">
                  <Check className="h-5 w-5 text-emerald-600" />
                </div>
                <p className="mt-3 text-[13px] font-bold text-slate-700">Semua beres 🎉</p>
                <p className="mt-1 text-[12px] text-slate-500">
                  Tidak ada pembayaran yang menunggu verifikasi.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {reviewQueue.map((d) => (
                  <div key={d.id} className="px-5 py-4">
                    <div className="flex items-start gap-3">
                      <Avatar name={d.name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-extrabold text-slate-900">
                          {d.name} · {rupiah(d.amount)}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[12px] text-slate-500">
                          “{d.message}”
                        </p>
                        <p className="mt-1 text-[11px] font-semibold text-slate-400">
                          {d.method} · {timeAgo(d.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => verify(d.id)} className="btn-primary flex-1 !py-2 !text-[12px]">
                        <Check className="h-3.5 w-3.5" /> Verifikasi
                      </button>
                      <button onClick={() => reject(d.id)} className="btn-danger !py-2 !text-[12px]">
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
              <h2 className="text-sm font-extrabold text-slate-900">Top pendukung</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {topSupporters.map((s, i) => (
                <div key={s.name} className="flex items-center gap-3 px-5 py-3">
                  <span
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg text-[11px] font-extrabold
                      ${i === 0 ? 'bg-sawer-400 text-jago-950' : 'bg-slate-100 text-slate-500'}`}
                  >
                    {i + 1}
                  </span>
                  <Avatar name={s.name} size="xs" />
                  <p className="min-w-0 flex-1 truncate text-[13px] font-bold text-slate-800">
                    {s.name}
                  </p>
                  <span className="shrink-0 text-[12px] font-extrabold text-slate-900">
                    {rupiah(s.total, { compact: true })}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Goal */}
          <div className="card p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Target dukungan
            </p>
            <p className="mt-1 text-[13px] font-extrabold text-slate-900">{creator.goal.title}</p>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-jago-500 to-jago-700"
                style={{
                  width: `${Math.min((creator.goal.current / creator.goal.target) * 100, 100)}%`,
                }}
              />
            </div>
            <div className="mt-2 flex justify-between text-[11px] font-semibold">
              <span className="text-jago-700">{rupiah(creator.goal.current, { compact: true })}</span>
              <span className="text-slate-400">
                dari {rupiah(creator.goal.target, { compact: true })}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
