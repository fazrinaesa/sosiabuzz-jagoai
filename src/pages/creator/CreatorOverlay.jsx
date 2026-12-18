import { useState, useEffect } from 'react'
import {
  Copy,
  Check,
  ExternalLink,
  MonitorPlay,
  Radio,
  Play,
  Sparkles,
  Sliders,
  BookOpen,
  Link2,
  ListOrdered,
  MessageSquare,
  QrCode,
  Target,
  RefreshCw,
} from 'lucide-react'
import { useStore } from '../../store/StoreContext'
import { api } from '../../lib/api'
import { OVERLAY_THEMES } from '../../lib/mockData'
import { rupiah } from '../../lib/format'
import { AlertCard } from '../OverlayPage'
import ImageUpload from '../../components/ImageUpload'
import OverlayGuide from './OverlayGuide'

const KIND_ICONS = {
  alert: Sparkles,
  goal: Target,
  top10: ListOrdered,
  recent: MessageSquare,
  qr: QrCode,
}

export default function CreatorOverlay() {
  const { creator, settings, updateSettings, verify, donations, apiEnabled, mode } = useStore()
  const connected = apiEnabled && mode === 'ready'
  const [copied, setCopied] = useState(null)
  const [tab, setTab] = useState('setup')
  const [tokens, setTokens] = useState(null)
  const [rotating, setRotating] = useState(null)

  const base = `${window.location.origin}/overlay/${creator.handle}`
  const overlayKinds = [
    { id: 'alert', label: 'Alert donasi', url: base },
    { id: 'goal', label: 'Target dukungan', url: `${base}/goal` },
    { id: 'top10', label: 'Top 10 pendukung', url: `${base}/top10` },
    { id: 'recent', label: 'Dukungan terbaru', url: `${base}/recent` },
    { id: 'qr', label: 'QR halaman donasi', url: `${base}/qr` },
  ]
  const sample = { name: 'Nisa', amount: 10_000, message: 'Makasih live-nya!' }
  const theme = OVERLAY_THEMES.find((t) => t.id === settings.overlayTheme) ?? OVERLAY_THEMES[0]

  // Ambil token overlay dari backend saat mode API aktif.
  useEffect(() => {
    if (!connected) return
    api.overlayTokens().then(({ data }) => {
      setTokens(Object.fromEntries(data.map((t) => [t.kind, t.token])))
    }).catch(() => {})
  }, [connected])

  // URL overlay memakai token saat tersedia (mode API).
  const urlWithToken = (kind, url) => {
    if (tokens?.[kind]) return `${url}?t=${tokens[kind]}`
    return url
  }

  const rotateToken = async (kind) => {
    setRotating(kind)
    try {
      const { data } = await api.rotateOverlayToken(kind)
      setTokens((prev) => ({ ...prev, [kind]: data.token }))
    } catch {
      /* abaikan — token lama tetap berlaku */
    } finally {
      setRotating(null)
    }
  }

  const copy = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(id)
      setTimeout(() => setCopied(null), 1800)
    } catch {
      /* clipboard diblokir browser */
    }
  }

  const testAlert = () => {
    // Prefer a real pending donation so the moderator sees real data,
    // otherwise fire a synthetic one so the button always does something.
    const latest = donations.find((d) => d.status === 'review')
    if (latest) {
      verify(latest.id)
      return
    }
    if (typeof BroadcastChannel === 'undefined') return
    const ch = new BroadcastChannel('sosiabuzz-jagoai')
    ch.postMessage({
      type: 'alert',
      donation: {
        id: 'test_alert',
        name: 'Penonton Uji',
        amount: 10_000,
        message: 'Ini contoh alert — tampil di OBS seperti donasi asli.',
      },
    })
    setTimeout(() => ch.close(), 300)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-slate-900">Overlay Live</h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Tampilkan alert donasi di OBS, TikTok LIVE Studio, atau Streamlabs.
          </p>
        </div>
        <div className="flex gap-1 rounded-full bg-white p-1 ring-1 ring-slate-200">
          {[
            { id: 'setup', label: 'Pemasangan', icon: MonitorPlay },
            { id: 'panduan', label: 'Panduan', icon: BookOpen },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-bold transition ${
                tab === id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'panduan' ? (
        <OverlayGuide urls={overlayKinds} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-5">
          {/* Pratinjau */}
          <div className="space-y-5 lg:col-span-3">
            <section className="panel">
              <div className="panel-head">
                <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
                  <MonitorPlay className="h-4 w-4 text-jago-600" /> Pratinjau
                </h2>
                <span className="chip bg-slate-100 text-slate-500">16:9 · 1080p</span>
              </div>

              <div
                className="relative grid aspect-video place-items-center p-6"
                style={{
                  background: 'radial-gradient(circle at 30% 20%, #315594 0%, #14213d 60%, #080e20 100%)',
                }}
              >
                <div className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">
                  <Radio className="h-3 w-3" /> Live
                </div>
                <div className="absolute right-4 top-4 rounded-lg bg-black/40 px-2 py-1 text-[10px] font-bold text-white/60">
                  pratinjau overlay
                </div>

                <div className="w-full max-w-full scale-95 md:max-w-[500px] md:scale-[0.9]">
                  <AlertCard donation={sample} theme={theme} progress={0.45} settings={settings} />
                </div>

                <p className="absolute bottom-4 text-[11px] font-semibold text-white/55">
                  Latar di sini hanya pratinjau — di OBS latarnya transparan
                </p>
              </div>
            </section>

            {/* Daftar overlay lain — ala SociaBuzz */}
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
                    <Link2 className="h-4 w-4 text-jago-600" /> Overlay lainnya
                  </h2>
                  <p className="text-[12px] text-slate-500">
                    Tempel URL yang sama dengan akhiran berbeda di Browser Source.
                  </p>
                </div>
              </div>

              <ul className="divide-y divide-slate-100">
                {overlayKinds.map((o) => {
                  const Icon = KIND_ICONS[o.id] ?? Sparkles
                  const fullUrl = urlWithToken(o.id, o.url)
                  return (
                    <li key={o.id} className="flex items-center gap-3 px-5 py-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-bold text-slate-900">{o.label}</p>
                        <p className="truncate font-mono text-[10.5px] text-slate-400" title={fullUrl}>
                          {fullUrl.replace(window.location.origin, '')}
                        </p>
                      </div>
                      {connected && (
                        <button
                          onClick={() => rotateToken(o.id)}
                          disabled={rotating === o.id}
                          title="Putar ulang token"
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${rotating === o.id ? 'animate-spin' : ''}`} />
                        </button>
                      )}
                      <button
                        onClick={() => copy(fullUrl, o.id)}
                        className="btn-ghost btn-xs"
                        aria-label={`Salin URL ${o.label}`}
                      >
                        {copied === o.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copied === o.id ? 'Tersalin' : 'Salin'}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          </div>

          {/* Pengaturan */}
          <div className="space-y-5 lg:col-span-2">
            <section className="panel p-5">
              <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
                <Sparkles className="h-4 w-4 text-sawer-500" /> URL Browser Source
              </h2>
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                <code className="min-w-0 flex-1 truncate text-[11.5px] text-slate-600" title={urlWithToken('alert', base)}>
                  {urlWithToken('alert', base)}
                </code>
                <button
                  onClick={() => copy(urlWithToken('alert', base), 'main')}
                  className="shrink-0 rounded-lg p-1.5 text-slate-500 transition hover:bg-white hover:text-slate-900"
                  aria-label="Salin URL overlay"
                >
                  {copied === 'main' ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>

              <div className="mt-3 flex gap-2">
                <a
                  href={urlWithToken('alert', base)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost btn-xs min-w-0 flex-1"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Buka
                </a>
                <button onClick={testAlert} className="btn-accent btn-xs min-w-0 flex-1">
                  <Play className="h-3.5 w-3.5" /> Uji alert
                </button>
              </div>

              <div className="mt-3 rounded-xl border border-amber-100 bg-amber-50/70 px-3 py-2.5">
                <p className="text-[11.5px] leading-relaxed text-amber-800">
                  <b>Tips OBS:</b> tambahkan <b>Browser Source</b>, tempel URL, atur{' '}
                  <b>Width 1920</b> × <b>Height 1080</b>, centang{' '}
                  <i>Shutdown source when not visible</i>.
                </p>
              </div>
            </section>

            <section className="panel">
              <div className="panel-head">
                <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
                  <Sliders className="h-4 w-4 text-jago-600" /> Tampilan & perilaku alert
                </h2>
              </div>

              <div className="space-y-4 p-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="label">Animasi saat muncul
                    <select className="input mt-1" value={settings.overlayAnimation || 'slide'} onChange={(e) => updateSettings({ overlayAnimation: e.target.value })}>
                      <option value="slide">Geser naik</option>
                      <option value="shake">Berguncang</option>
                      <option value="pop">Membesar</option>
                      <option value="fade">Memudar</option>
                    </select>
                  </label>
                  <label className="label">Suara notifikasi
                    <select className="input mt-1" value={settings.overlaySound || 'bell'} onChange={(e) => updateSettings({ overlaySound: e.target.value })}>
                      <option value="bell">Bell</option>
                      <option value="chime">Chime</option>
                      <option value="pop">Pop</option>
                      <option value="silent">Tanpa suara</option>
                    </select>
                  </label>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <label className="label">Warna latar alert</label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={settings.overlayBackgroundColor || '#14213d'} onChange={(e) => updateSettings({ overlayBackgroundColor: e.target.value })} aria-label="Warna latar alert" className="h-9 w-12 rounded border border-slate-200" />
                    <span className="text-xs text-slate-500">Latar dibuat sedikit buram agar teks terbaca.</span>
                  </div>
                  <label className="label mt-4">Atau gambar latar</label>
                  <ImageUpload kind="overlay" value={settings.overlayBackgroundUrl || ''} onChange={(url) => updateSettings({ overlayBackgroundUrl: url })} apiEnabled={connected} label="Unggah latar alert" />
                </div>
                <div>
                  <label className="label">Tema warna</label>
                  <div className="grid grid-cols-2 gap-2">
                    {OVERLAY_THEMES.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => updateSettings({ overlayTheme: t.id })}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-[12px] font-bold transition ${
                          settings.overlayTheme === t.id
                            ? 'border-jago-500 bg-jago-50/40 text-jago-700 ring-2 ring-jago-100'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className="h-4 w-4 rounded-full ring-2 ring-white shadow-sm"
                          style={{ background: t.accent }}
                          aria-hidden="true"
                        />
                        {t.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="label">
                    Durasi tampil · <b className="num text-slate-900">{settings.alertDuration} detik</b>
                  </label>
                  <input
                    type="range"
                    min="3"
                    max="30"
                    value={settings.alertDuration}
                    onChange={(e) => updateSettings({ alertDuration: Number(e.target.value) })}
                    className="w-full accent-jago-600"
                  />
                </div>

                {/* Perilaku alert — dulu tercecer di halaman Pengaturan. */}
                <div className="divide-y divide-slate-100 border-t border-slate-100">
                  {[
                    { key: 'soundEnabled', label: 'Suara alert', desc: 'Bunyikan efek suara setiap alert muncul.' },
                    { key: 'ttsEnabled', label: 'Bacakan pesan (Text-to-Speech)', desc: 'Pesan pendukung dibacakan otomatis oleh suara sintetis.' },
                    { key: 'gifEnabled', label: 'Animasi GIF', desc: 'Tampilkan animasi pada alert.' },
                  ].map(({ key, label, desc }) => (
                    <label key={key} className="flex cursor-pointer items-start gap-3 py-3">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(settings[key])}
                        onClick={() => updateSettings({ [key]: !settings[key] })}
                        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition ${
                          settings[key] ? 'bg-jago-600' : 'bg-slate-300'
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
                            settings[key] ? 'left-[18px]' : 'left-0.5'
                          }`}
                        />
                      </button>
                      <span className="min-w-0">
                        <span className="block text-[13px] font-bold text-slate-800">{label}</span>
                        <span className="mt-0.5 block text-[12px] leading-relaxed text-slate-500">
                          {desc}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>

                {settings.ttsEnabled && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                    <label className="label">TTS hanya untuk dukungan minimal</label>
                    <input
                      type="number"
                      className="input !bg-white"
                      value={settings.ttsMinAmount}
                      onChange={(e) => updateSettings({ ttsMinAmount: Number(e.target.value) })}
                    />
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      Isi 0 agar semua dukungan dibacakan. Saat ini{' '}
                      {settings.ttsMinAmount > 0
                        ? `mulai ${rupiah(settings.ttsMinAmount)}`
                        : 'semua dukungan'}
                      .
                    </p>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  )
}
