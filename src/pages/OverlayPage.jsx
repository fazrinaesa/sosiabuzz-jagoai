import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useStore } from '../store/StoreContext'
import { OVERLAY_THEMES } from '../lib/mockData'
import { api } from '../lib/api'
import { rupiah, initials, maskBannedWords } from '../lib/format'

const CHANNEL_NAME = 'sosiabuzz-jagoai'
const ANIMATIONS = { slide: 'alert-slide', shake: 'alert-shake', pop: 'alert-pop', fade: 'alert-fade' }

function playAlertSound(kind) {
  if (kind === 'silent') return
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return
  const context = new AudioContextClass()
  const notes = kind === 'chime' ? [523, 659, 784] : kind === 'pop' ? [440] : [880, 660]
  notes.forEach((frequency, index) => {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = kind === 'pop' ? 'triangle' : 'sine'
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, context.currentTime + index * 0.13)
    gain.gain.exponentialRampToValueAtTime(0.16, context.currentTime + index * 0.13 + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + index * 0.13 + 0.42)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(context.currentTime + index * 0.13)
    oscillator.stop(context.currentTime + index * 0.13 + 0.43)
  })
  setTimeout(() => context.close(), 1100)
}

/**
 * Alert card shown on the OBS Browser Source.
 * Kept visually heavy so it reads well at 1080p and when downscaled.
 *
 * `bannedWords` comes from creator settings — filtering happens here so the
 * raw message never leaves the console unfiltered (PRD F-12).
 */
export function AlertCard({ donation, theme, progress = 0, bannedWords = [], settings = {} }) {
  if (!donation) return null

  const name = maskBannedWords(donation.name, bannedWords)
  const message = maskBannedWords(donation.message, bannedWords)

  return (
    <div
      className={`relative flex w-full max-w-[560px] flex-col gap-3 overflow-hidden rounded-2xl px-5 py-4 backdrop-blur-xl ${ANIMATIONS[settings.overlayAnimation] ?? ANIMATIONS.slide}`}
      style={{
        backgroundColor: `${settings.overlayBackgroundColor || '#14213d'}dd`,
        backgroundImage: settings.overlayBackgroundUrl ? `linear-gradient(rgba(0,0,0,.4),rgba(0,0,0,.6)),url("${settings.overlayBackgroundUrl}")` : undefined,
        backgroundPosition: 'center',
        backgroundSize: 'cover',
        border: `1.5px solid ${theme.accent}55`,
        boxShadow: `0 0 0 1px ${theme.accent}22, 0 20px 60px -15px rgba(0,0,0,0.7)`,
      }}
    >
      <div className="flex w-full items-center gap-4">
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
      {donation.mediaUrl && (donation.mediaType?.startsWith('video/')
        ? <video src={donation.mediaUrl} autoPlay muted playsInline className="max-h-52 w-full rounded-xl object-contain" />
        : <img src={donation.mediaUrl} alt="Media dari pendukung" className="max-h-52 w-full rounded-xl object-contain" />)}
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
  const { handle } = useParams()
  const { settings } = useStore()
  const [publicSettings, setPublicSettings] = useState(null)
  const activeSettings = publicSettings ? { ...settings, ...publicSettings } : settings
  const [current, setCurrent] = useState(null)
  const [progress, setProgress] = useState(0)
  const pendingRef = useRef([])
  const seenRef = useRef(new Set())

  const theme = useMemo(
    () => OVERLAY_THEMES.find((t) => t.id === activeSettings.overlayTheme) ?? OVERLAY_THEMES[0],
    [activeSettings.overlayTheme],
  )

  useEffect(() => {
    if (!import.meta.env.VITE_API_URL || !handle) return
    let active = true
    const load = () => api.publicOverlaySettings(handle).then(({ data }) => {
      if (active) setPublicSettings({
        overlayTheme: data.overlay_theme,
        overlayAnimation: data.overlay_animation,
        overlaySound: data.overlay_sound,
        overlayBackgroundColor: data.overlay_background_color,
        overlayBackgroundUrl: data.overlay_background_url,
        alertDuration: data.alert_duration_seconds,
        soundEnabled: data.alert_sound_enabled,
        profanityFilter: data.profanity_filter,
        bannedWords: data.banned_words,
      })
    }).catch(() => {})
    load()
    const timer = setInterval(load, 10000)
    return () => { active = false; clearInterval(timer) }
  }, [handle])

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

  useEffect(() => {
    const base = import.meta.env.VITE_API_BASE_URL
    if (!base || !handle) return
    let active = true
    let cursor = Date.now()
    let timer
    const poll = async () => {
      try {
        const response = await fetch(`${base}/overlay/alerts?handle=${encodeURIComponent(handle)}&after=${cursor - 1}`)
        if (!response.ok) throw new Error('Alert tidak tersedia')
        const body = await response.json()
        if (!active) return
        for (const event of body.events || []) {
          if (seenRef.current.has(event.id)) continue
          seenRef.current.add(event.id)
          setCurrent((previous) => {
            if (previous) { pendingRef.current.push(event); return previous }
            return event
          })
        }
        cursor = Math.max(cursor, body.cursor || cursor)
      } catch {
        // Lanjut polling agar overlay pulih saat backend tersedia kembali.
      }
      if (active) timer = setTimeout(poll, 2000)
    }
    poll()
    return () => { active = false; clearTimeout(timer) }
  }, [handle])

  // Progress + auto dismiss, then drain the local queue.
  useEffect(() => {
    if (!current) return
    if (activeSettings.soundEnabled !== false) playAlertSound(activeSettings.overlaySound || 'bell')
    const duration = Math.max(activeSettings.alertDuration, 2) * 1000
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
  }, [current, activeSettings.alertDuration, activeSettings.overlaySound, activeSettings.soundEnabled])

  const debug = new URLSearchParams(window.location.search).get('debug') === '1'

  return (
    <div className="flex min-h-screen w-full items-end justify-center p-8 pb-16">
      {current ? (
        <AlertCard
          donation={current}
          theme={theme}
          progress={progress}
          bannedWords={activeSettings.profanityFilter ? activeSettings.bannedWords : []}
          settings={activeSettings}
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
