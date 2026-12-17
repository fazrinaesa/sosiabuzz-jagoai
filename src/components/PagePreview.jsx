import {
  BadgeCheck,
  Heart,
  Users,
  Eye,
  Coffee,
  Sparkles,
  ShieldCheck,
  Zap,
  Share2,
} from 'lucide-react'
import { rupiah, numberID, timeAgo } from '../lib/format'
import { QUICK_AMOUNTS } from '../lib/donationRules'
import Avatar from './Avatar'

/**
 * Preview halaman publik (sisi pemberi donasi).
 *
 * Presentasional — tidak memanggil store atau router, hanya menerima data.
 * `device` mengubah lebar dan kepadatan layout, bukan sekadar memperkecil
 * tampilan desktop: di mobile kolom menjadi satu dan tombol melebar penuh.
 */
export default function PagePreview({
  device = 'desktop',
  creator,
  donations = [],
  settings = {},
  topSupporters = [],
}) {
  const mobile = device === 'mobile'
  const tablet = device === 'tablet'

  const accent = settings.pageCoverColor || '#2f5bb7'
  const accentText = { color: accent }
  const accentBg = { background: accent }

  const verified = donations.filter((d) => d.status === 'verified')
  const total = verified.reduce((s, d) => s + d.amount, 0)
  const goal = creator?.goal ?? { title: '', target: 0, current: 0 }
  const goalPct = goal.target ? Math.min((total / goal.target) * 100, 100) : 0

  const supporterCount = new Set(
    verified.map((d) => (d.isAnonymous ? 'Anonim' : d.name)),
  ).size
  const supporterTarget = settings.pageSupporterGoalTarget ?? 0
  const supporterPct = supporterTarget
    ? Math.min((supporterCount / supporterTarget) * 100, 100)
    : 0

  const showGoal = settings.pageShowGoal !== false && goal.title
  const showQuick = settings.pageShowQuickAmounts !== false
  const showTrust = settings.pageShowTrustBadges !== false
  const showTop = settings.showTopSupporters !== false
  const showMessages = settings.showMessages !== false
  const showSupporterGoal = settings.pageSupporterGoal === true
  const customOn = settings.pageCustomEnabled === true
  const customPrice = settings.pageCustomItemPrice ?? 0

  return (
    <div className={`bg-white ${mobile ? 'text-[13px]' : 'text-[14px]'}`}>
      {/* Top bar */}
      <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-2.5">
        <span className="grid h-6 w-6 place-items-center rounded-lg bg-gradient-to-br from-jago-400 to-jago-700 text-[11px]">
          🤖
        </span>
        <span className="text-[12px] font-extrabold text-slate-900">
          SosiaBuzz
          <span className="ml-1 text-[9px] font-extrabold uppercase tracking-wider text-jago-500">
            JagoAI
          </span>
        </span>
        <span className="ml-auto flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-bold text-slate-500">
          <Share2 className="h-2.5 w-2.5" /> Bagikan
        </span>
      </div>

      {/* Cover: gambar bila ada, kalau tidak warna solid */}
      <div
        className={`relative overflow-hidden ${mobile ? 'h-24' : tablet ? 'h-28' : 'h-32'}`}
        style={
          settings.pageCoverUrl
            ? {
                backgroundImage: `url(${settings.pageCoverUrl})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : { background: accent }
        }
      >
        {!settings.pageCoverUrl && (
          <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_20%_30%,#fff_1px,transparent_1px)] [background-size:20px_20px]" />
        )}
        {creator?.isLive && (
          <div className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> Live
          </div>
        )}
      </div>

      <div className={`mx-auto ${mobile ? 'px-4' : 'px-6'} ${tablet ? 'max-w-xl' : 'max-w-2xl'}`}>
        {/* Profil */}
        <div className="-mt-10 flex flex-col items-center text-center">
          <div className="rounded-full bg-white p-1 shadow-sm">
            <Avatar
              name={creator?.displayName}
              emoji={creator?.avatarEmoji}
              src={creator?.avatarUrl}
              size={mobile ? 'lg' : 'xl'}
            />
          </div>

          <h1
            className={`mt-2 flex items-center justify-center gap-1 font-extrabold tracking-tight text-slate-900 ${
              mobile ? 'text-[17px]' : 'text-[20px]'
            }`}
          >
            {creator?.displayName}
            {creator?.verified && <BadgeCheck className="h-4 w-4" style={accentText} />}
          </h1>

          <p className="text-[11px] font-semibold text-slate-400">@{creator?.handle}</p>

          {creator?.bio ? (
            <p className="mt-2 max-w-md text-[11.5px] leading-relaxed text-slate-600">
              {creator.bio}
            </p>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-[10.5px] font-semibold text-slate-500">
            {settings.showTotalCollected !== false && (
              <span className="flex items-center gap-1">
                <Heart className="h-3 w-3" style={accentText} />
                <span className="num">{rupiah(total, { compact: true })}</span> terkumpul
              </span>
            )}
            {settings.showSupporterCount !== false && (
              <span className="flex items-center gap-1">
                <Users className="h-3 w-3" style={accentText} />
                <span className="num">{numberID(supporterCount)}</span> pendukung
              </span>
            )}
            {creator?.isLive && (
              <span className="flex items-center gap-1 text-red-600">
                <Eye className="h-3 w-3" />
                <span className="num">{numberID(creator.liveViewers ?? 0)}</span> nonton
              </span>
            )}
          </div>

          {/* Tombol CTA */}
          <div className={`mt-4 w-full space-y-2 ${mobile ? 'max-w-full' : 'max-w-xs'}`}>
            <button
              className="flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[12.5px] font-extrabold text-white shadow-sm"
              style={accentBg}
            >
              <Heart className="h-3.5 w-3.5" />
              {settings.pageSupportButtonText || 'Dukung sekarang'}
            </button>

            {customOn && (
              <button className="flex w-full items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-[12.5px] font-extrabold text-slate-700">
                {settings.pageCustomItemImage ? (
                  <img
                    src={settings.pageCustomItemImage}
                    alt={settings.pageCustomItemName || 'item'}
                    className="h-4 w-4 rounded object-cover"
                  />
                ) : (
                  <Coffee className="h-3.5 w-3.5" />
                )}
                {settings.pageCustomButtonText || 'Traktir Kopi'}
                {customPrice > 0 && (
                  <span className="text-[10.5px] font-semibold text-slate-400">
                    · {rupiah(customPrice, { compact: true })}/{settings.pageCustomItemName || 'unit'}
                  </span>
                )}
              </button>
            )}
          </div>

          {/* Pesan untuk pendukung */}
          {settings.pageMessage ? (
            <div className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-center text-[11.5px] italic leading-relaxed text-slate-600">
                “{settings.pageMessage}”
              </p>
            </div>
          ) : null}
        </div>

        {/* Target dukungan */}
        {showGoal && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                <Sparkles className="h-3 w-3" style={accentText} /> Target dukungan
              </p>
              <p className="num text-[10.5px] font-bold" style={accentText}>
                {Math.round(goalPct)}%
              </p>
            </div>
            <p className="mt-1 text-[12.5px] font-extrabold text-slate-900">{goal.title}</p>
            {goal.description ? (
              <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-500">
                {goal.description}
              </p>
            ) : null}
            <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white">
              <div className="h-full rounded-full" style={{ ...accentBg, width: `${goalPct}%` }} />
            </div>
            <div className="mt-1.5 flex justify-between text-[10px] font-semibold">
              <span className="num text-slate-700">{rupiah(total, { compact: true })}</span>
              <span className="num text-slate-400">
                {goal.target > 0 ? `dari ${rupiah(goal.target, { compact: true })}` : 'terkumpul'}
              </span>
            </div>
          </div>
        )}

        {/* Target jumlah pendukung */}
        {showSupporterGoal && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                <Users className="h-3 w-3" style={accentText} /> Target pendukung
              </p>
              <p className="num text-[10.5px] font-bold" style={accentText}>
                {Math.round(supporterPct)}%
              </p>
            </div>
            <p className="mt-1 text-[12.5px] font-extrabold text-slate-900">
              {settings.pageSupporterGoalTitle || 'Target pendukung'}
            </p>
            {settings.pageSupporterGoalDesc ? (
              <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-500">
                {settings.pageSupporterGoalDesc}
              </p>
            ) : null}
            <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white">
              <div
                className="h-full rounded-full"
                style={{ ...accentBg, width: `${supporterPct}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[10px] font-semibold">
              <span className="num text-slate-700">{numberID(supporterCount)} pendukung</span>
              <span className="num text-slate-400">
                {supporterTarget > 0 ? `dari ${numberID(supporterTarget)}` : 'terkumpul'}
              </span>
            </div>
          </div>
        )}

        {/* Trust badges */}
        {showTrust && (
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { icon: ShieldCheck, label: 'Pembayaran aman', sub: 'QRIS resmi' },
              { icon: Zap, label: 'Alert instan', sub: 'Langsung tampil' },
              { icon: Heart, label: '100% ke kreator', sub: 'Tanpa potongan' },
            ].map(({ icon: Icon, label, sub }) => (
              <div key={label} className="rounded-lg border border-slate-200 p-2 text-center">
                <Icon className="mx-auto h-3.5 w-3.5" style={accentText} />
                <p className="mt-1 text-[9.5px] font-extrabold text-slate-800">{label}</p>
                <p className="text-[8.5px] text-slate-400">{sub}</p>
              </div>
            ))}
          </div>
        )}

        {/* Pendukung teratas */}
        {showTop && topSupporters.length > 0 && (
          <div className="mt-6">
            <h2 className="text-[12.5px] font-extrabold text-slate-900">Pendukung teratas</h2>
            <div className="mt-2 space-y-1.5">
              {topSupporters.slice(0, 3).map((s, i) => (
                <div
                  key={s.name}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2"
                >
                  <span
                    className={`grid h-5 w-5 place-items-center rounded-md text-[9px] font-extrabold ${
                      i === 0 ? 'bg-sawer-400 text-jago-950' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {i + 1}
                  </span>
                  <Avatar name={s.name} size="xs" />
                  <p className="min-w-0 flex-1 truncate text-[11px] font-bold text-slate-900">
                    {s.name}
                  </p>
                  <span className="num text-[10.5px] font-extrabold text-slate-900">
                    {rupiah(s.total, { compact: true })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pesan terbaru */}
        {showMessages && verified.length > 0 && (
          <div className="mt-6">
            <h2 className="text-[12.5px] font-extrabold text-slate-900">Pesan terbaru</h2>
            <div className="mt-2 space-y-2">
              {verified.slice(0, 3).map((d) => (
                <div key={d.id} className="rounded-lg border border-slate-200 bg-white p-2.5">
                  <div className="flex items-center gap-2">
                    <Avatar name={d.name} size="xs" />
                    <p className="truncate text-[10.5px] font-extrabold text-slate-900">{d.name}</p>
                    <span
                      className="chip !text-[9px]"
                      style={{ background: `${accent}14`, color: accent }}
                    >
                      {rupiah(d.amount, { compact: true })}
                    </span>
                    <span className="ml-auto shrink-0 text-[9px] text-slate-400">
                      {timeAgo(d.paidAt ?? d.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[10.5px] leading-relaxed text-slate-600">
                    “{d.message}”
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Nominal cepat */}
        {showQuick && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <h2 className="text-[12px] font-extrabold text-slate-900">Dukung dengan cepat</h2>
            <p className="mt-0.5 text-[10px] text-slate-500">
              Pilih nominal, isi pesan, lalu bayar lewat QRIS.
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-1.5">
              {QUICK_AMOUNTS.slice(0, 6).map((amt) => (
                <span
                  key={amt}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-center text-[10.5px] font-extrabold"
                  style={accentText}
                >
                  {rupiah(amt, { compact: true })}
                </span>
              ))}
            </div>
            <p className="mt-2 text-[9px] text-slate-400">
              Minimum {rupiah(settings.minAmount ?? 10000)}
            </p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 border-t border-slate-100 py-6 text-center">
          <div className="flex items-center justify-center gap-1.5">
            <span className="grid h-5 w-5 place-items-center rounded-md bg-gradient-to-br from-jago-400 to-jago-700 text-[9px]">
              🤖
            </span>
            <span className="text-[10.5px] font-extrabold text-slate-700">SosiaBuzz JagoAI</span>
          </div>
          <p className="mt-1.5 text-[9px] text-slate-400">
            Ditenagai JagoAI Pay · Pembayaran diproses lewat QRIS
          </p>
        </div>
      </div>
    </div>
  )
}
