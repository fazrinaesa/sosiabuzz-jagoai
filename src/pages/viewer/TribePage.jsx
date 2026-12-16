import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Heart,
  Share2,
  BadgeCheck,
  Users,
  Eye,
  ChevronLeft,
  Video,
  Code2,
  Link2,
  Globe,
  Coffee,
  Sparkles,
  ShieldCheck,
  Zap,
} from 'lucide-react'
import { useStore } from '../../store/StoreContext'
import { QUICK_AMOUNTS } from '../../lib/donationRules'
import { rupiah, numberID, timeAgo } from '../../lib/format'
import Avatar from '../../components/Avatar'
import { PAGE_THEMES, COVER_PRESETS } from '../../lib/pageTheme'

export default function TribePage() {
  const { handle } = useParams()
  const { creator, donations, settings, topSupporters } = useStore()
  const [shareCopied, setShareCopied] = useState(false)
  const navigate = useNavigate()

  const verified = useMemo(() => donations.filter((d) => d.status === 'verified'), [donations])
  const totalVerified = useMemo(() => verified.reduce((s, d) => s + d.amount, 0), [verified])

  const goalPct = creator.goal.target
    ? Math.min((totalVerified / creator.goal.target) * 100, 100)
    : 0

  const theme = PAGE_THEMES[settings.pageThemeColor] ?? PAGE_THEMES.jago
  const cover = COVER_PRESETS[settings.pageCoverPreset] ?? COVER_PRESETS.jago
  const showGoal = settings.pageShowGoal !== false && creator.goal.title
  const showQuick = settings.pageShowQuickAmounts !== false
  const showTrust = settings.pageShowTrustBadges !== false

  // Yang dibagikan adalah tautan pendek donasi, bukan URL halaman ini —
  // kreator menempelkannya di bio, penonton langsung mendarat di form.
  const donationUrl = `${window.location.origin}/jagoai`

  const share = async () => {
    // Di HP, pakai sheet bawaan sistem (WhatsApp, IG, dll).
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Dukung ${creator.displayName}`,
          text: `Kirim dukungan untuk ${creator.displayName} lewat QRIS.`,
          url: donationUrl,
        })
        return
      } catch {
        // Pengguna membatalkan sheet — jatuh ke salin.
      }
    }
    try {
      await navigator.clipboard.writeText(donationUrl)
      setShareCopied(true)
      setTimeout(() => setShareCopied(false), 1800)
    } catch {
      /* clipboard diblokir browser */
    }
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-slate-100 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <Link
            to="/"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100"
            aria-label="Kembali"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <Link to="/" className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-jago-400 to-jago-700 text-[13px]">
              🤖
            </span>
            <span className="text-[13px] font-extrabold text-slate-900">
              SosiaBuzz<span className="ml-1 text-[10px] font-extrabold uppercase tracking-wider text-jago-500">JagoAI</span>
            </span>
          </Link>
          <button
            onClick={share}
            className="ml-auto flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-[12px] font-bold text-slate-600 transition hover:bg-slate-50"
            aria-label="Bagikan tautan donasi"
          >
            <Share2 className="h-3.5 w-3.5" />
            {shareCopied ? 'Tersalin' : 'Bagikan'}
          </button>
        </div>
      </header>

      {/* Cover */}
      <div
        className={`relative h-36 overflow-hidden bg-gradient-to-br ${cover} sm:h-48`}
        style={
          settings.pageCoverUrl
            ? { backgroundImage: `url(${settings.pageCoverUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
            : undefined
        }
      >
        {!settings.pageCoverUrl && (
          <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(circle_at_20%_30%,#fff_1px,transparent_1px)] [background-size:22px_22px]" />
        )}
        {creator.isLive && (
          <div className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-wider text-white shadow-lg">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> Live sekarang
          </div>
        )}
      </div>

      <div className="mx-auto max-w-3xl px-4">
        {/* Profile head */}
        <div className="-mt-14 flex flex-col items-center text-center sm:-mt-16">
          <div className="rounded-full bg-white p-1.5 shadow-soft">
            <Avatar name={creator.displayName} emoji={creator.avatarEmoji} size="2xl" />
          </div>

          <h1 className="mt-3 flex items-center justify-center gap-1.5 text-2xl font-extrabold tracking-tight text-slate-900">
            {creator.displayName}
            {creator.verified && <BadgeCheck className="h-5 w-5 text-jago-500" />}
          </h1>
          <p className="text-[13px] font-semibold text-slate-400">@{handle || creator.handle}</p>
          {settings.pageTagline ? (
            <p className="mt-1.5 max-w-md text-[13px] font-semibold text-slate-500">
              {settings.pageTagline}
            </p>
          ) : null}
          <p className="mt-2 max-w-md text-[13.5px] leading-relaxed text-slate-600">
            {creator.bio}
          </p>

          <div className="mt-4 flex items-center gap-4 text-[12px] font-semibold text-slate-500">
            <span className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-jago-500" />
              {numberID(creator.followers)} pengikut
            </span>
            <span className="h-1 w-1 rounded-full bg-slate-300" />
            <span className="flex items-center gap-1.5">
              <Heart className="h-3.5 w-3.5 text-rose-500" />
              {numberID(verified.length)} dukungan
            </span>
            {creator.isLive && (
              <>
                <span className="h-1 w-1 rounded-full bg-slate-300" />
                <span className="flex items-center gap-1.5 text-red-600">
                  <Eye className="h-3.5 w-3.5" />
                  {numberID(creator.liveViewers)} nonton
                </span>
              </>
            )}
          </div>

          {/* CTAs */}
          <div className="mt-6 w-full max-w-sm space-y-2.5">
            <button
              onClick={() => navigate(`/${handle || creator.handle}/support`)}
              className="btn-accent w-full !rounded-full !py-3.5 !text-[15px] shadow-md"
            >
              <Heart className="h-[18px] w-[18px]" /> {settings.pageSupportButtonText || 'Dukung sekarang'}
            </button>
            <button
              onClick={() => navigate(`/${handle || creator.handle}/support?preset=coffee`)}
              className="btn-primary w-full !rounded-full !py-3.5 !text-[15px]"
            >
              <Coffee className="h-[18px] w-[18px]" /> {settings.pageTipButtonText || 'Traktir kopi'}
            </button>
          </div>

          {settings.pageMessage ? (
            <div className="mt-4 w-full max-w-md rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-center text-[12.5px] italic leading-relaxed text-slate-600">
                “{settings.pageMessage}”
              </p>
            </div>
          ) : null}
        </div>

        {/* Goal */}
        {showGoal && (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50/60 p-5">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-sawer-500" /> Target dukungan
            </p>
            <p className={`text-[12px] font-bold ${theme.accentText}`}>{Math.round(goalPct)}%</p>
          </div>
          <p className="mt-1.5 text-[14px] font-extrabold text-slate-900">{creator.goal.title}</p>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white">
            <div
              className={`h-full rounded-full ${theme.accent}`}
              style={{ width: `${goalPct}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between text-[11.5px] font-semibold">
            <span className="text-slate-700">{rupiah(totalVerified)}</span>
            <span className="text-slate-400">
              {creator.goal.target > 0 ? `dari ${rupiah(creator.goal.target)}` : 'terkumpul'}
            </span>
          </div>
        </div>
        )}

        {/* Trust badges */}
        {showTrust && (
        <div className="mt-6 grid grid-cols-3 gap-2.5">
          {[
            { icon: ShieldCheck, label: 'Pembayaran aman', sub: 'QRIS resmi' },
            { icon: Zap, label: 'Alert instan', sub: 'Langsung tampil' },
            { icon: Heart, label: '100% ke kreator', sub: 'Tanpa potongan' },
          ].map(({ icon: Icon, label, sub }) => (
            <div key={label} className="rounded-xl border border-slate-200 p-3 text-center">
              <Icon className="mx-auto h-4 w-4 text-jago-500" />
              <p className="mt-1.5 text-[11px] font-extrabold text-slate-800">{label}</p>
              <p className="text-[10px] text-slate-400">{sub}</p>
            </div>
          ))}
        </div>
        )}

        {/* Supporters */}
        {settings.showTopSupporters !== false && topSupporters.length > 0 && (
        <section className="mt-8">
          <div className="flex items-end justify-between">
            <h2 className="text-[15px] font-extrabold text-slate-900">Pendukung teratas</h2>
            <span className="text-[11.5px] font-semibold text-slate-400">Bulan ini</span>
          </div>
          <div className="mt-3 space-y-2">
            {topSupporters.slice(0, 3).map((s, i) => (
              <div
                key={s.name}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5"
              >
                <span
                  className={`grid h-6 w-6 place-items-center rounded-lg text-[10.5px] font-extrabold
                    ${i === 0 ? 'bg-sawer-400 text-jago-950' : 'bg-slate-100 text-slate-500'}`}
                >
                  {i + 1}
                </span>
                <Avatar name={s.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-slate-900">{s.name}</p>
                  <p className="text-[11px] text-slate-400">{s.count}× dukungan</p>
                </div>
                <span className="text-[12.5px] font-extrabold text-slate-900">
                  {rupiah(s.total, { compact: true })}
                </span>
              </div>
            ))}
          </div>
        </section>
        )}

        {/* Recent messages */}
        {settings.showMessages !== false && verified.length > 0 && (
        <section className="mt-8">
          <h2 className="text-[15px] font-extrabold text-slate-900">Pesan terbaru</h2>
          <div className="mt-3 space-y-2.5">
            {verified.slice(0, 5).map((d) => (
              <div key={d.id} className="rounded-xl border border-slate-200 bg-white p-3.5">
                <div className="flex items-center gap-2.5">
                  <Avatar name={d.name} size="xs" />
                  <p className="text-[12.5px] font-extrabold text-slate-900">{d.name}</p>
                  <span className="chip bg-sawer-50 text-sawer-600">{rupiah(d.amount)}</span>
                  <span className="ml-auto text-[10.5px] text-slate-400">
                    {timeAgo(d.paidAt ?? d.createdAt)}
                  </span>
                </div>
                <p className="mt-2 text-[12.5px] leading-relaxed text-slate-600">“{d.message}”</p>
              </div>
            ))}
          </div>
        </section>
        )}

        {/* Quick amounts */}
        {showQuick && (
        <section className={`mt-8 rounded-2xl border p-5 ${theme.ring} ${theme.soft}`}>
          <h2 className="text-[14px] font-extrabold text-slate-900">Dukung dengan cepat</h2>
          <p className="mt-0.5 text-[12px] text-slate-500">
            Pilih nominal, isi pesan, lalu bayar lewat QRIS.
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {QUICK_AMOUNTS.slice(0, 6).map((amt) => (
              <button
                key={amt}
                onClick={() => navigate(`/${handle || creator.handle}/support?amount=${amt}`)}
                className={`rounded-xl border bg-white px-2 py-2.5 text-[12.5px] font-extrabold transition ${theme.ring} ${theme.accentText}`}
              >
                {rupiah(amt, { compact: true })}
              </button>
            ))}
          </div>
          <p className="mt-2.5 text-[10.5px] text-slate-400">
            Minimum {rupiah(settings.minAmount)}
          </p>
        </section>
        )}

        {/* Footer */}
        <footer className="mt-10 border-t border-slate-100 py-8 text-center">
          <div className="flex items-center justify-center gap-2">
            <span className="grid h-6 w-6 place-items-center rounded-md bg-gradient-to-br from-jago-400 to-jago-700 text-[11px]">
              🤖
            </span>
            <span className="text-[12px] font-extrabold text-slate-700">SosiaBuzz JagoAI</span>
          </div>
          <p className="mt-2 text-[10.5px] text-slate-400">
            Ditenagai JagoAI Pay · Pembayaran diproses lewat QRIS
          </p>
          <div className="mt-3 flex items-center justify-center gap-2">
            {[Video, Code2, Link2, Globe].map((Icon, i) => (
              <span
                key={i}
                className="grid h-7 w-7 place-items-center rounded-full bg-slate-100 text-slate-400"
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
            ))}
          </div>
        </footer>
      </div>
    </div>
  )
}
