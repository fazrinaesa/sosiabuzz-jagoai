import { useEffect, useState } from 'react'
import {
  Save,
  ShieldCheck,
  Bell,
  CreditCard,
  User,
  AlertTriangle,
  Trash2,
  Check,
  Sliders,
  Link as LinkIcon,
  Camera,
  Globe,
  Lock,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStore } from '../../store/StoreContext'
import { PAYMENT_METHODS } from '../../lib/mockData'
import Avatar from '../../components/Avatar'
import { rupiah } from '../../lib/format'
import { api } from '../../lib/api'

function Toggle({ checked, onChange, label, description }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-3">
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
        <span className="block text-[13px] font-bold text-slate-800">{label}</span>
        {description && (
          <span className="mt-0.5 block text-[12px] leading-relaxed text-slate-500">
            {description}
          </span>
        )}
      </span>
    </label>
  )
}

const TABS = [
  { id: 'profil', label: 'Profil', icon: User },
  { id: 'donasi', label: 'Donasi', icon: CreditCard },
  { id: 'notifikasi', label: 'Notifikasi', icon: Bell },
  { id: 'keamanan', label: 'Keamanan', icon: ShieldCheck },
]

export default function CreatorSettings() {
  const { creator, settings, updateSettings, reset, updateProfile, mode } = useStore()
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState('profil')
  const [sessionData, setSessionData] = useState(null)
  const [sessionError, setSessionError] = useState('')
  const [profile, setProfile] = useState({
    displayName: creator.displayName ?? '',
    bio: creator.bio ?? '',
  })

  // `creator` baru terisi setelah hydrate API. Sinkronkan tanpa effect:
  // bandingkan nilai, bukan referensi (objek creator dibuat ulang tiap render).
  const creatorKey = `${creator.displayName}|${creator.bio ?? ''}`
  const [seenKey, setSeenKey] = useState(creatorKey)
  if (seenKey !== creatorKey) {
    setSeenKey(creatorKey)
    setProfile({ displayName: creator.displayName ?? '', bio: creator.bio ?? '' })
  }

  useEffect(() => {
    if (tab !== 'keamanan' || mode !== 'ready') return
    let active = true
    api.sessions().then(({ data }) => {
      if (active) { setSessionData(data); setSessionError('') }
    }).catch((error) => {
      if (active) setSessionError(error.status === 404 ? 'Backend sesi belum aktif. Jalankan FastAPI terbaru.' : error.message || 'Gagal memuat sesi')
    })
    return () => { active = false }
  }, [tab, mode])

  const save = async () => {
    setSaving(true)
    try {
      if (updateProfile) await updateProfile(profile)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-slate-900">Pengaturan</h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Profil, aturan donasi, dan notifikasi. Tampilan alert diatur di halaman Overlay.
          </p>
        </div>
        <button onClick={save} disabled={saving} className="btn-primary">
          {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {saving ? 'Menyimpan…' : saved ? 'Tersimpan' : 'Simpan perubahan'}
        </button>
      </div>

      {/* Tab */}
      <div className="scroll-slim flex gap-1 overflow-x-auto rounded-full bg-white p-1 ring-1 ring-slate-200 w-fit max-w-full">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-bold transition ${
              tab === id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </div>

      {/* ---------- PROFIL ---------- */}
      {tab === 'profil' && (
        <div className="space-y-5">
          <section className="panel">
            <div className="panel-head">
              <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
                <User className="h-4 w-4 text-jago-600" /> Profil kreator
              </h2>
            </div>

            <div className="p-5">
              {/* Banner + avatar */}
              <div className="relative mb-5 overflow-hidden rounded-2xl bg-gradient-to-r from-jago-600 via-jago-500 to-jago-400 p-5">
                <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/15 blur-2xl" />
                <div className="relative flex items-center gap-4">
                  <div className="shrink-0 rounded-full ring-4 ring-white/80">
                    <Avatar name={creator.displayName} emoji={creator.avatarEmoji} size="xl" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-white/70">
                      Halaman publik
                    </p>
                    <p className="mt-1 truncate text-[17px] font-extrabold text-white">
                      {creator.displayName}
                    </p>
                    <p className="truncate text-[13px] font-medium text-white/75">
                      @{creator.handle}
                    </p>
                  </div>
                </div>
              </div>

              <button className="btn-ghost btn-xs mb-5">
                <Camera className="h-3.5 w-3.5" /> Ganti avatar
              </button>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">Nama tampilan</label>
                  <input
                    className="input"
                    value={profile.displayName}
                    onChange={(e) => setProfile((p) => ({ ...p, displayName: e.target.value.slice(0, 100) }))}
                  />
                </div>
                <div>
                  <label className="label">Username</label>
                  <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm">
                    <Globe className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="text-slate-400">sosiabuzz.jagoai.dev/</span>
                    <span className="font-semibold text-slate-700">{creator.handle}</span>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Bio singkat</label>
                  <textarea
                    className="input min-h-[76px] resize-y"
                    value={profile.bio}
                    onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value.slice(0, 500) }))}
                  />
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    Tampil di halaman donasi publik dan kartu pendukung.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
                <Globe className="h-4 w-4 text-jago-600" /> Tautan publik
              </h2>
            </div>
            <div className="space-y-2 p-5">
              <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-3">
                <div className="min-w-0">
                  <p className="text-[12.5px] font-bold text-slate-900">Halaman donasi</p>
                  <p className="truncate text-[11.5px] text-slate-500">
                    /{creator.handle}/tribe
                  </p>
                </div>
                <Link to={`/${creator.handle}/tribe`} target="_blank" className="btn-ghost btn-xs shrink-0">
                  Buka
                </Link>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-3">
                <div className="min-w-0">
                  <p className="text-[12.5px] font-bold text-slate-900">Overlay OBS</p>
                  <p className="truncate text-[11.5px] text-slate-500">
                    /overlay/{creator.handle}
                  </p>
                </div>
                <Link to="/kreator/overlay" className="btn-ghost btn-xs shrink-0">
                  Atur
                </Link>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ---------- DONASI ---------- */}
      {tab === 'donasi' && (
        <div className="space-y-5">
          <section className="panel">
            <div className="panel-head">
              <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
                <CreditCard className="h-4 w-4 text-jago-600" /> Aturan donasi
              </h2>
            </div>

            <div className="p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">Nominal minimum</label>
                  <input
                    type="number"
                    className="input"
                    value={settings.minAmount}
                    onChange={(e) => updateSettings({ minAmount: Number(e.target.value) })}
                  />
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    Saat ini {rupiah(settings.minAmount)}. JagoAI Pay membatasi minimum Rp10.000 di
                    sisi gateway.
                  </p>
                </div>
                <div>
                  <label className="label">Batas waktu pembayaran</label>
                  <select className="input" defaultValue="15">
                    <option value="5">5 menit</option>
                    <option value="15">15 menit</option>
                    <option value="30">30 menit</option>
                    <option value="60">1 jam</option>
                  </select>
                </div>
              </div>

              <div className="mt-3 divide-y divide-slate-100">
                <Toggle
                  checked={settings.autoApprove}
                  onChange={(v) => updateSettings({ autoApprove: v })}
                  label="Alert otomatis tanpa verifikasi"
                  description="Aktifkan hanya jika webhook pembayaran sudah tersambung. Tanpa ini, moderator harus klik Verifikasi."
                />
                <Toggle
                  checked={settings.requireName}
                  onChange={(v) => updateSettings({ requireName: v })}
                  label="Wajib isi nama"
                  description="Jika dimatikan, pendukung bisa mengirim sebagai anonim."
                />
                <Toggle
                  checked={settings.acceptMessage}
                  onChange={(v) => updateSettings({ acceptMessage: v })}
                  label="Izinkan pesan dari pendukung"
                  description="Pesan tampil di alert overlay dan dashboard."
                />
                <Toggle
                  checked={settings.profanityFilter}
                  onChange={(v) => updateSettings({ profanityFilter: v })}
                  label="Filter kata kasar"
                  description="Pesan yang mengandung kata terlarang disensor otomatis di overlay & halaman publik."
                />
              </div>

              {settings.profanityFilter && (
                <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <label className="label">Kata yang disensor</label>
                  <input
                    value={settings.bannedWords.join(', ')}
                    onChange={(e) =>
                      updateSettings({
                        bannedWords: e.target.value
                          .split(',')
                          .map((w) => w.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="pisahkan dengan koma"
                    className="input !bg-white"
                  />
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    {settings.bannedWords.length} kata aktif. Pesan tetap tersimpan utuh untuk audit,
                    hanya tampilannya yang disensor.
                  </p>
                </div>
              )}

              <div className="mt-4 rounded-xl border border-slate-200 p-3.5">
                <label className="label">Biaya layanan 5% ditanggung oleh</label>
                <div className="mt-1 grid gap-2 sm:grid-cols-2">
                  {[
                    { id: 'creator', label: 'Kreator (saya)', note: 'Pendukung bayar nominal penuh' },
                    { id: 'supporter', label: 'Pendukung', note: 'Ditambahkan 5% ke tagihan' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => updateSettings({ serviceFeeBorneBy: opt.id })}
                      className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                        settings.serviceFeeBorneBy === opt.id
                          ? 'border-jago-500 bg-jago-50/40 ring-2 ring-jago-100'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <p className="text-[12.5px] font-extrabold text-slate-900">{opt.label}</p>
                      <p className="text-[11px] text-slate-500">{opt.note}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
                  <CreditCard className="h-4 w-4 text-jago-600" /> Metode pembayaran
                </h2>
                <p className="text-[12px] text-slate-500">
                  Disediakan oleh JagoAI Pay. QRIS mencakup OVO, ShopeePay, DANA, GoPay, dan
                  m-banking.
                </p>
              </div>
            </div>

            <div className="space-y-2 p-5">
              {PAYMENT_METHODS.map((m) => (
                <div
                  key={m.code}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-3 transition hover:border-slate-300"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-[10px] font-extrabold text-slate-500">
                    {m.label.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-bold text-slate-900">{m.label}</p>
                    <p className="text-[11px] text-slate-500">{m.note}</p>
                  </div>
                  <span className="chip bg-emerald-50 text-emerald-700">Aktif</span>
                  <span className="hidden text-[11px] font-semibold text-slate-400 sm:inline">
                    {m.fee}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ---------- NOTIFIKASI ---------- */}
      {tab === 'notifikasi' && (
        <section className="panel">
          <div className="panel-head">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
              <Bell className="h-4 w-4 text-jago-600" /> Notifikasi
            </h2>
          </div>
          <div className="p-5">
            <div className="divide-y divide-slate-100">
              <Toggle
                checked={settings.emailNotifications}
                onChange={(v) => updateSettings({ emailNotifications: v })}
                label="Notifikasi email"
                description="Ringkasan harian dukungan masuk."
              />
            </div>
            <div className="mt-3 rounded-xl bg-slate-50 p-3.5">
              <p className="text-[11.5px] leading-relaxed text-slate-600">
                Suara alert, Text-to-Speech, dan animasi GIF diatur di halaman{' '}
                <Link to="/kreator/overlay" className="font-bold text-jago-700 hover:underline">
                  Overlay Live
                </Link>
                .
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ---------- KEAMANAN ---------- */}
      {tab === 'keamanan' && (
        <div className="space-y-5">
          <section className="panel">
            <div className="panel-head">
              <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600" /> Keamanan
              </h2>
            </div>
            <div className="space-y-2 p-5 text-[12.5px]">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-3">
                <span className="flex items-center gap-2 text-slate-600">
                  <Lock className="h-3.5 w-3.5 text-slate-400" /> Verifikasi 2 langkah
                </span>
                <span className="font-bold text-slate-500">Belum tersedia</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-3">
                <span className="text-slate-600">Sesi aktif</span>
                <span className="font-bold text-slate-700">{mode === 'ready' ? sessionData ? `${sessionData.active_count} perangkat` : 'Memuat…' : 'Mode demo'}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-3">
                <span className="text-slate-600">Metode masuk</span>
                <span className="font-bold text-slate-700">Email & Google</span>
              </div>
            </div>
            {sessionError && <p className="px-5 pb-4 text-xs font-semibold text-rose-600">{sessionError}</p>}
          </section>

          {mode === 'ready' && sessionData && (
            <section className="panel">
              <div className="panel-head"><h2 className="text-[15px] font-bold text-slate-900">Riwayat login</h2></div>
              <div className="divide-y divide-slate-100 p-5 pt-1">
                {sessionData.sessions.length === 0 && <p className="py-3 text-xs text-slate-500">Belum ada riwayat login.</p>}
                {sessionData.sessions.map((item) => (
                  <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                    <div>
                      <p className="font-bold text-slate-800">{item.method === 'google' ? 'Google' : 'Email'} · {new Date(item.created_at).toLocaleString('id-ID')}</p>
                      <p className="mt-1 max-w-[420px] truncate text-slate-500" title={item.user_agent || ''}>{item.ip_address || 'IP tidak tersedia'} · {item.user_agent || 'Perangkat tidak diketahui'}</p>
                    </div>
                    <span className={item.active ? 'font-bold text-emerald-600' : 'text-slate-500'}>{item.active ? 'Aktif' : 'Berakhir'}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="panel border-rose-200">
            <div className="panel-head border-rose-100">
              <h2 className="flex items-center gap-2 text-[15px] font-bold text-rose-700">
                <AlertTriangle className="h-4 w-4" /> Zona berbahaya
              </h2>
            </div>
            <div className="p-5">
              <p className="text-[12px] leading-relaxed text-slate-500">
                Reset semua data demo (donasi, pengaturan, antrean overlay) ke kondisi awal.
              </p>
              <button onClick={reset} className="btn-danger mt-3 w-full">
                <Trash2 className="h-4 w-4" /> Reset data demo
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Pintasan ke halaman yang mengatur sisanya */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-dashed border-slate-200 px-4 py-3.5">
        <Link
          to="/kreator/overlay"
          className="flex items-center gap-1.5 text-[12px] font-bold text-jago-700 hover:underline"
        >
          <Sliders className="h-3.5 w-3.5" /> Atur tampilan & perilaku alert
        </Link>
        <span className="text-slate-300">·</span>
        <Link
          to="/kreator/target"
          className="flex items-center gap-1.5 text-[12px] font-bold text-jago-700 hover:underline"
        >
          <LinkIcon className="h-3.5 w-3.5" /> Atur target dukungan
        </Link>
      </div>
    </div>
  )
}
