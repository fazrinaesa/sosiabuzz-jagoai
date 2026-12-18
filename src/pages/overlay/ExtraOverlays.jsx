import { useMemo } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { useStore } from '../../store/StoreContext'
import { OVERLAY_THEMES } from '../../lib/mockData'
import { rupiah, initials, maskBannedWords, percent } from '../../lib/format'


/** Kerangka transparan yang sama untuk semua overlay pendukung. */
function Frame({ theme, children, className = '' }) {
  return (
    <div className={`flex min-h-screen w-full items-end justify-center p-8 pb-16 ${className}`}>
      <div
        className="w-full max-w-[560px] rounded-2xl px-5 py-4 backdrop-blur-md"
        style={{
          background: theme.bg,
          border: `1.5px solid ${theme.accent}55`,
          boxShadow: `0 0 0 1px ${theme.accent}22, 0 20px 60px -15px rgba(0,0,0,0.7)`,
        }}
      >
        {children}
      </div>
    </div>
  )
}

function Header({ title, sub }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-2">
      <p className="text-[15px] font-extrabold text-white drop-shadow">{title}</p>
      {sub && <span className="text-[11px] font-bold text-white/50">{sub}</span>}
    </div>
  )
}

/**
 * Top 10 & Recent (PRD F-15). Keduanya berbagi bentuk daftar yang sama —
 * bedanya hanya sumber data dan label, jadi satu komponen cukup.
 */
export function LeaderboardOverlay({ kind = 'top10' }) {
  const { donations, settings } = useStore()

  const theme = useMemo(
    () => OVERLAY_THEMES.find((t) => t.id === settings.overlayTheme) ?? OVERLAY_THEMES[0],
    [settings.overlayTheme],
  )

  const rows = useMemo(() => {
    const verified = donations.filter((d) => d.status === 'verified')

    if (kind === 'recent') {
      return verified
        .slice()
        .sort((a, b) => new Date(b.paidAt ?? b.createdAt) - new Date(a.paidAt ?? a.createdAt))
        .slice(0, 10)
        .map((d) => ({ key: d.id, name: d.name, amount: d.amount, count: null }))
    }

    const map = new Map()
    verified.forEach((d) => {
      const key = d.isAnonymous ? 'Anonim' : d.name
      const prev = map.get(key) ?? { key, name: key, amount: 0, count: 0 }
      map.set(key, { ...prev, amount: prev.amount + d.amount, count: prev.count + 1 })
    })
    return [...map.values()].sort((a, b) => b.amount - a.amount).slice(0, 10)
  }, [donations, kind])

  const banned = settings.profanityFilter ? settings.bannedWords : []

  return (
    <Frame theme={theme}>
      <Header
        title={kind === 'recent' ? 'Dukungan terbaru' : 'Top pendukung'}
        sub={kind === 'recent' ? '10 terakhir' : '10 teratas'}
      />
      <div className="space-y-1.5">
        {rows.map((r, i) => (
          <div key={r.key} className="flex items-center gap-2.5">
            <span
              className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-[10.5px] font-extrabold text-white"
              style={{ background: i === 0 ? theme.accent : 'rgba(255,255,255,0.12)' }}
            >
              {i + 1}
            </span>
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-white/10 text-[9px] font-extrabold text-white/80">
              {initials(maskBannedWords(r.name, banned))}
            </span>
            <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-white/90">
              {maskBannedWords(r.name, banned)}
            </span>
            {r.count > 1 && (
              <span className="shrink-0 text-[10.5px] font-semibold text-white/40">
                {r.count}×
              </span>
            )}
            <span className="shrink-0 text-[12.5px] font-extrabold text-white">
              {rupiah(r.amount)}
            </span>
          </div>
        ))}
        {rows.length === 0 && (
          <p className="py-3 text-center text-[12px] font-semibold text-white/40">
            Belum ada dukungan
          </p>
        )}
      </div>
    </Frame>
  )
}

/** Target dukungan di layar live (PRD F-13). */
export function GoalOverlay() {
  const { donations, goal, settings } = useStore()
  const theme = useMemo(
    () => OVERLAY_THEMES.find((t) => t.id === settings.overlayTheme) ?? OVERLAY_THEMES[0],
    [settings.overlayTheme],
  )

  const collected = donations
    .filter((d) => d.status === 'verified')
    .reduce((s, d) => s + d.amount, 0)
  const pct = percent(collected, goal.target)
  const hidden = !goal.target

  return (
    <Frame theme={theme}>
      <Header title={goal.title || 'Target dukungan'} />
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[22px] font-extrabold text-white drop-shadow">{rupiah(collected)}</p>
        {!hidden && (
          <p className="text-[12px] font-bold text-white/60">dari {rupiah(goal.target)}</p>
        )}
      </div>
      <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-white/15">
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{ width: `${hidden ? 100 : Math.min(pct, 100)}%`, background: theme.accent }}
        />
      </div>
      <p className="mt-1.5 text-right text-[11.5px] font-extrabold" style={{ color: theme.accent }}>
        {hidden ? 'Terima kasih!' : pct >= 100 ? 'Tercapai 🎉' : `${pct}%`}
      </p>
    </Frame>
  )
}

/** QR menuju halaman publik (PRD F-16). */
export function QrOverlay() {
  const { creator, settings } = useStore()
  const theme = useMemo(
    () => OVERLAY_THEMES.find((t) => t.id === settings.overlayTheme) ?? OVERLAY_THEMES[0],
    [settings.overlayTheme],
  )

  const url = `${window.location.origin}/${creator.handle}/tribe`

  return (
    <Frame theme={theme} className="!items-center !pb-8">
      <div className="text-center">
        <p className="text-[15px] font-extrabold text-white drop-shadow">Dukung lewat sini</p>
        <p className="mt-0.5 text-[11.5px] font-semibold text-white/55">
          Scan pakai kamera ponsel
        </p>
        <div className="mx-auto mt-3 w-fit rounded-xl bg-white p-3">
          <QRCodeSVG value={url} size={168} level="M" bgColor="#ffffff" fgColor="#131e3d" />
        </div>
        <p className="mt-2.5 text-[11px] font-bold text-white/70">
          {creator.handle}
        </p>
      </div>
    </Frame>
  )
}
