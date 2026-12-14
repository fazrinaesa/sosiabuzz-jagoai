import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../store/StoreContext'
import { OVERLAY_THEMES } from '../lib/mockData'
import { rupiah, initials, maskBannedWords } from '../lib/format'

const CHANNEL_NAME = 'sosiabuzz-jagoai'

/**
 * Alert card shown on the OBS Browser Source.
 * Kept visually heavy so it reads well at 1080p and when downscaled.
 *
 * `bannedWords` comes from creator settings — filtering happens here so the
 * raw message never leaves the console unfiltered (PRD F-12).
 */
export function AlertCard({ donation, theme, progress = 0, bannedWords = [] }) {
  if (!donation) return null

  const name = maskBannedWords(donation.name, bannedWords)
  const message = maskBannedWords(donation.message, bannedWords)

  return (
    <div
      className="flex w-full max-w-[560px] items-center gap-4 rounded-2xl px-5 py-4
                 backdrop-blur-md animate-float-in"
      style={{
        background: theme.bg,
        border: `1.5px solid ${theme.accent}55`,
        boxShadow: `0 0 0 1px ${theme.accent}22, 0 20px 60px -15px rgba(0,0,0,0.7)`,
      }}
    >
      {/* Avatar */}
      <div
        className="grid h-14 w-14 shrink-0 place-items-center rounded-xl text-lg font-extrabold text-white"
        style={{ background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent}99)` }}
      >
        {initials(name)}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="truncate text-[17px] font-extrabold text-white drop-shadow">
            {name}
          </span>
          <span
            className="shrink-0 rounded-md px-2 py-0.5 text-[13px] font-extrabold text-white"
            style={{ background: theme.accent }}
          >
            {rupiah(donation.amount)}
          </span>
        </div>
        <p className="mt-1 line-clamp-2 text-[14px] leading-snug text-white/85">
          {message}
        </p>

        {/* Progress bar */}
        <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full transition-[width] duration-100 ease-linear"
            style={{ width: `${Math.min(progress * 100, 100)}%`, background: theme.accent }}
          />
        </div>
      </div>
    </div>
  )
}

/**
 * Full-screen overlay used as OBS Browser Source.
 *
 * Deliberately PASSIVE: it never writes to the shared store. It only listens
 * on the BroadcastChannel for `alert` messages pushed by the moderator
 * dashboard, so the console and the overlay can never fight over state.
 */
export default function OverlayPage() {
  const { settings } = useStore()
  const [current, setCurrent] = useState(null)
  const [progress, setProgress] = useState(0)
  const pendingRef = useRef([])

  const theme = useMemo(
    () => OVERLAY_THEMES.find((t) => t.id === settings.overlayTheme) ?? OVERLAY_THEMES[0],
    [settings.overlayTheme],
  )

  // Listen for alerts from the dashboard tab.
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const ch = new BroadcastChannel(CHANNEL_NAME)
    ch.onmessage = (e) => {
      if (e.data?.type !== 'alert' || !e.data.donation) return
      setCurrent((prev) => {
        if (prev) {
          // busy → queue it locally, FIFO
          pendingRef.current.push(e.data.donation)
          return prev
        }
        return e.data.donation
      })
    }
    return () => ch.close()
  }, [])

  // Progress + auto dismiss, then drain the local queue.
  useEffect(() => {
    if (!current) return
    const duration = Math.max(settings.alertDuration, 2) * 1000
    const started = Date.now()
    const tick = setInterval(() => {
      const p = (Date.now() - started) / duration
      setProgress(p)
      if (p >= 1) {
        clearInterval(tick)
        const next = pendingRef.current.shift() ?? null
        setCurrent(next)
        setProgress(0)
      }
    }, 60)
    return () => clearInterval(tick)
  }, [current, settings.alertDuration])

  const debug = new URLSearchParams(window.location.search).get('debug') === '1'

  return (
    <div className="flex min-h-screen w-full items-end justify-center p-8 pb-16">
      {current ? (
        <AlertCard
          donation={current}
          theme={theme}
          progress={progress}
          bannedWords={settings.profanityFilter ? settings.bannedWords : []}
        />
      ) : (
        debug && (
          <div className="rounded-xl border border-dashed border-slate-400/50 bg-black/40 px-4 py-2 text-xs font-bold text-white/70">
            Overlay siap · menunggu donasi
          </div>
        )
      )}
    </div>
  )
}
