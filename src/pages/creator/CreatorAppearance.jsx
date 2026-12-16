import { useState, useEffect, useRef } from 'react'
import {
  ChevronDown,
  Image,
  User,
  Type,
  MousePointerClick,
  MessageSquare,
  Target,
  Users,
  Sparkles,
  Eye,
  EyeOff,
  Smartphone,
  Tablet,
  Monitor,
  ExternalLink,
  Check,
  RotateCcw,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStore } from '../../store/StoreContext'
import PagePreview from '../../components/PagePreview'

const DEVICES = [
  { id: 'mobile', label: 'Mobile', icon: Smartphone, width: 390 },
  { id: 'tablet', label: 'Tablet', icon: Tablet, width: 820 },
  { id: 'desktop', label: 'Desktop', icon: Monitor, width: 1280 },
]

const COVER_PRESETS = [
  { id: 'jago', label: 'JagoAI', cls: 'from-jago-700 via-jago-600 to-jago-400' },
  { id: 'sunset', label: 'Sunset', cls: 'from-orange-600 via-rose-500 to-amber-300' },
  { id: 'mint', label: 'Mint', cls: 'from-emerald-700 via-teal-500 to-cyan-300' },
  { id: 'midnight', label: 'Midnight', cls: 'from-slate-900 via-indigo-800 to-violet-600' },
  { id: 'plain', label: 'Polos', cls: 'from-slate-200 via-slate-100 to-white' },
]

const THEME_COLORS = [
  { id: 'jago', label: 'Biru', dot: 'bg-jago-600' },
  { id: 'sawer', label: 'Emas', dot: 'bg-sawer-500' },
  { id: 'emerald', label: 'Hijau', dot: 'bg-emerald-600' },
  { id: 'rose', label: 'Merah', dot: 'bg-rose-600' },
  { id: 'slate', label: 'Gelap', dot: 'bg-slate-900' },
]

function Toggle({ checked, onChange, label, description }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-2.5">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition ${
          checked ? 'bg-jago-600' : 'bg-slate-300'
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
            checked ? 'left-[18px]' : 'left-0.5'
          }`}
        />
      </button>
      <span className="min-w-0">
        <span className="block text-[12.5px] font-bold text-slate-800">{label}</span>
        {description && (
          <span className="mt-0.5 block text-[11.5px] leading-relaxed text-slate-500">
            {description}
          </span>
        )}
      </span>
    </label>
  )
}

function Accordion({ icon: Icon, title, open, onToggle, children }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <button
        onClick={onToggle}
        className="flex w-full items-center gap-2.5 px-4 py-3.5 text-left transition hover:bg-slate-50"
        aria-expanded={open}
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
          <Icon className="h-4 w-4" />
        </span>
        <span className="flex-1 text-[13px] font-bold text-slate-900">{title}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && <div className="border-t border-slate-100 px-4 py-3.5">{children}</div>}
    </div>
  )
}

export default function CreatorAppearance() {
  const { creator, settings, updateSettings, donations, topSupporters } = useStore()
  const [device, setDevice] = useState('mobile')
  const [open, setOpen] = useState('cover')
  const [saved, setSaved] = useState(false)
  const stageRef = useRef(null)
  const [scale, setScale] = useState(1)

  // Hitung skala agar preview selebar device asli tetap muat di kolom.
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const compute = () => {
      const avail = el.clientWidth
      const target = DEVICES.find((d) => d.id === device)?.width ?? 390
      setScale(Math.min(1, avail / target))
    }
    compute()
    const ro = new ResizeObserver(compute)
    ro.observe(el)
    return () => ro.disconnect()
  }, [device])

  const active = DEVICES.find((d) => d.id === device) ?? DEVICES[0]

  const toggle = (id) => setOpen((v) => (v === id ? null : id))

  const save = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const resetAppearance = () => {
    updateSettings({
      pageCoverUrl: '',
      pageCoverPreset: 'jago',
      pageThemeColor: 'jago',
      pageTagline: '',
      pageSupportButtonText: 'Dukung sekarang',
      pageTipButtonText: 'Traktir kopi',
      pageMessage: '',
      pageShowGoal: true,
      pageShowQuickAmounts: true,
      pageShowTrustBadges: true,
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-slate-900">
            Tampilan Halaman
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Atur bagaimana halaman donasimu terlihat oleh pendukung. Perubahan langsung terlihat
            di preview.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to={`/${creator.handle}/tribe`}
            target="_blank"
            className="btn-ghost btn-xs"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Lihat halaman
          </Link>
          <button onClick={save} className="btn-primary btn-xs">
            {saved ? <Check className="h-3.5 w-3.5" /> : null}
            {saved ? 'Tersimpan' : 'Simpan'}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        {/* ============ KIRI: pengaturan ============ */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <p className="eyebrow">Pengaturan halaman</p>
            <button
              onClick={resetAppearance}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 transition hover:text-slate-700"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>

          <Accordion
            icon={Image}
            title="Gambar Sampul"
            open={open === 'cover'}
            onToggle={() => toggle('cover')}
          >
            <div className="grid grid-cols-5 gap-2">
              {COVER_PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => updateSettings({ pageCoverPreset: p.id })}
                  className={`group relative aspect-video overflow-hidden rounded-lg bg-gradient-to-br ${p.cls} ring-2 transition ${
                    settings.pageCoverPreset === p.id
                      ? 'ring-jago-500'
                      : 'ring-transparent hover:ring-slate-200'
                  }`}
                  title={p.label}
                >
                  {settings.pageCoverPreset === p.id && (
                    <span className="absolute inset-0 grid place-items-center bg-black/20">
                      <Check className="h-3.5 w-3.5 text-white" />
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="mt-3">
              <label className="label">Atau tempel URL gambar sendiri</label>
              <input
                className="input !py-2 !text-[12.5px]"
                value={settings.pageCoverUrl}
                onChange={(e) => updateSettings({ pageCoverUrl: e.target.value })}
                placeholder="https://…/banner.jpg"
              />
              <p className="mt-1.5 text-[11px] text-slate-400">
                Disarankan 1200×400 px. Kosongkan untuk memakai preset.
              </p>
            </div>
          </Accordion>

          <Accordion
            icon={Sparkles}
            title="Warna Aksen"
            open={open === 'theme'}
            onToggle={() => toggle('theme')}
          >
            <div className="flex flex-wrap gap-2">
              {THEME_COLORS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => updateSettings({ pageThemeColor: c.id })}
                  className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-bold transition ${
                    settings.pageThemeColor === c.id
                      ? 'border-slate-900 bg-slate-50 text-slate-900'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className={`h-3.5 w-3.5 rounded-full ${c.dot}`} />
                  {c.label}
                </button>
              ))}
            </div>
          </Accordion>

          <Accordion
            icon={User}
            title="Informasi Profil"
            open={open === 'profile'}
            onToggle={() => toggle('profile')}
          >
            <div>
              <label className="label">Tagline singkat</label>
              <input
                className="input !py-2 !text-[12.5px]"
                value={settings.pageTagline}
                onChange={(e) => updateSettings({ pageTagline: e.target.value.slice(0, 120) })}
                placeholder="Asisten AI buat kreator Indonesia"
              />
              <p className="mt-1.5 text-[11px] text-slate-400">
                Tampil di bawah nama. Bio lengkap diatur di Pengaturan.
              </p>
            </div>
          </Accordion>

          <Accordion
            icon={MousePointerClick}
            title="Tombol Beri Dukungan"
            open={open === 'buttons'}
            onToggle={() => toggle('buttons')}
          >
            <div className="space-y-3">
              <div>
                <label className="label">Teks tombol utama</label>
                <input
                  className="input !py-2 !text-[12.5px]"
                  value={settings.pageSupportButtonText}
                  onChange={(e) =>
                    updateSettings({ pageSupportButtonText: e.target.value.slice(0, 50) })
                  }
                  placeholder="Dukung sekarang"
                />
              </div>
              <div>
                <label className="label">Teks tombol kedua</label>
                <input
                  className="input !py-2 !text-[12.5px]"
                  value={settings.pageTipButtonText}
                  onChange={(e) =>
                    updateSettings({ pageTipButtonText: e.target.value.slice(0, 50) })
                  }
                  placeholder="Traktir kopi"
                />
              </div>
            </div>
          </Accordion>

          <Accordion
            icon={MessageSquare}
            title="Pesan Untuk Pendukung"
            open={open === 'message'}
            onToggle={() => toggle('message')}
          >
            <label className="label">Pesan di bawah tombol</label>
            <textarea
              className="input min-h-[70px] resize-y !py-2 !text-[12.5px]"
              value={settings.pageMessage}
              onChange={(e) => updateSettings({ pageMessage: e.target.value.slice(0, 300) })}
              placeholder="Makasih sudah dukung live-ku! 🙏"
            />
            <p className="mt-1.5 text-[11px] text-slate-400">
              {settings.pageMessage.length}/300 karakter
            </p>
          </Accordion>

          <Accordion
            icon={Target}
            title="Jumlah Terkumpul"
            open={open === 'total'}
            onToggle={() => toggle('total')}
          >
            <div className="divide-y divide-slate-100">
              <Toggle
                checked={settings.showTotalCollected !== false}
                onChange={(v) => updateSettings({ showTotalCollected: v })}
                label="Tampilkan total terkumpul"
                description="Nominal total dukungan terverifikasi terlihat oleh pendukung."
              />
              <Toggle
                checked={settings.pageShowGoal !== false}
                onChange={(v) => updateSettings({ pageShowGoal: v })}
                label="Tampilkan target dukungan"
                description="Bar progres target tampil di halaman publik."
              />
            </div>
          </Accordion>

          <Accordion
            icon={Users}
            title="Jumlah Pendukung"
            open={open === 'supporters'}
            onToggle={() => toggle('supporters')}
          >
            <div className="divide-y divide-slate-100">
              <Toggle
                checked={settings.showSupporterCount !== false}
                onChange={(v) => updateSettings({ showSupporterCount: v })}
                label="Tampilkan jumlah pendukung"
                description="Jumlah orang yang sudah mendukung."
              />
              <Toggle
                checked={settings.showTopSupporters !== false}
                onChange={(v) => updateSettings({ showTopSupporters: v })}
                label="Tampilkan pendukung teratas"
                description="Peringkat 3 pendukung terbesar."
              />
              <Toggle
                checked={settings.showMessages !== false}
                onChange={(v) => updateSettings({ showMessages: v })}
                label="Tampilkan pesan terbaru"
                description="Pesan dari pendukung di halaman publik."
              />
            </div>
          </Accordion>

          <Accordion
            icon={Type}
            title="Pengaturan Halaman Lainnya"
            open={open === 'other'}
            onToggle={() => toggle('other')}
          >
            <div className="divide-y divide-slate-100">
              <Toggle
                checked={settings.pageShowQuickAmounts !== false}
                onChange={(v) => updateSettings({ pageShowQuickAmounts: v })}
                label="Tampilkan pilihan nominal cepat"
                description="Tombol nominal cepat (Rp10rb, Rp25rb, dst.)."
              />
              <Toggle
                checked={settings.pageShowTrustBadges !== false}
                onChange={(v) => updateSettings({ pageShowTrustBadges: v })}
                label="Tampilkan lencana kepercayaan"
                description="Tiga lencana: pembayaran aman, alert instan, 100% ke kreator."
              />
            </div>
          </Accordion>
        </div>

        {/* ============ KANAN: preview ============ */}
        <div className="lg:sticky lg:top-20 lg:self-start">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
            {/* Toolbar device */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
              <p className="flex items-center gap-2 text-[13px] font-bold text-slate-900">
                <Eye className="h-4 w-4 text-jago-600" /> Preview halaman publik
              </p>
              <div className="flex gap-1 rounded-full bg-slate-100 p-1">
                {DEVICES.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setDevice(id)}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-bold transition ${
                      device === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Frame device — dirender pada lebar asli device lalu di-zoom agar
                muat kolom. `zoom` dipakai (bukan transform) supaya layout ikut
                mengecil sehingga tidak ada konten terpotong. */}
            <div className="flex justify-center bg-slate-100/70 p-4 sm:p-6">
              <div
                ref={stageRef}
                className="flex w-full justify-center overflow-hidden"
              >
                <div
                  style={{ width: active.width, zoom: scale }}
                  className={`shrink-0 overflow-hidden bg-white shadow-lift ${
                    device === 'mobile'
                      ? 'rounded-[28px] border-[10px] border-slate-900'
                      : device === 'tablet'
                        ? 'rounded-[20px] border-[10px] border-slate-800'
                        : 'rounded-lg border border-slate-300'
                  }`}
                >
                  <div className="scroll-slim max-h-[560px] overflow-y-auto">
                    <PagePreview
                      device={device}
                      creator={creator}
                      donations={donations}
                      settings={settings}
                      topSupporters={topSupporters}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-2.5 text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                {device === 'mobile' ? (
                  <Smartphone className="h-3 w-3" />
                ) : device === 'tablet' ? (
                  <Tablet className="h-3 w-3" />
                ) : (
                  <Monitor className="h-3 w-3" />
                )}
                {active.label} · {active.width}px
              </span>
              <span>Inilah yang dilihat pemberi donasi</span>
            </div>
          </div>

          <p className="mt-3 flex items-start gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-slate-500">
            <EyeOff className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            Toggle yang dimatikan membuat blok tersebut hilang dari halaman publik. Pesan pendukung
            tetap tersimpan — hanya tidak ditampilkan.
          </p>
        </div>
      </div>
    </div>
  )
}
