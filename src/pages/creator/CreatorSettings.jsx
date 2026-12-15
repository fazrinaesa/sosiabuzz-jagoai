import { useState } from 'react'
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
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStore } from '../../store/StoreContext'
import { PAYMENT_METHODS } from '../../lib/mockData'
import Avatar from '../../components/Avatar'
import { rupiah } from '../../lib/format'

function Toggle({ checked, onChange, label, description }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-3">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition
          ${checked ? 'bg-jago-600' : 'bg-slate-300'}`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all
            ${checked ? 'left-[18px]' : 'left-0.5'}`}
        />
      </button>
      <span className="min-w-0">
        <span className="block text-[13px] font-bold text-slate-800">{label}</span>
        {description && <span className="mt-0.5 block text-[12px] leading-relaxed text-slate-500">{description}</span>}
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
  const { creator, settings, updateSettings, reset } = useStore()
  const [saved, setSaved] = useState(false)
  const [tab, setTab] = useState('profil')

  const save = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-wider text-jago-600">Konfigurasi</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">Pengaturan</h1>
          <p className="mt-1 text-sm text-slate-500">Profil, aturan donasi, dan notifikasi. Tampilan alert diatur di halaman Overlay.</p>
        </div>
        <button onClick={save} className="btn-primary shadow-md shadow-jago-500/25">
          {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {saved ? 'Tersimpan' : 'Simpan perubahan'}
        </button>
      </div>

      {/* Tab */}
      <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 pb-0">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-[12.5px] font-bold transition
              ${tab === id ? 'bg-white text-jago-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </div>

      {/* ---------- PROFIL ---------- */}
      {tab === 'profil' && (
        <section className="card-gradient p-4 sm:p-5">
          <h2 className="flex items-center gap-2 text-[16px] font-bold text-slate-900">
            <User className="h-5 w-5 text-jago-600" /> Profil kreator
          </h2>
          <div className="mt-5 flex items-center gap-4">
            <Avatar name={creator.displayName} emoji={creator.avatarEmoji} size="xl" />
            <div>
              <button className="btn-ghost !py-1.5 !text-[12px]">Ganti avatar</button>
              <p className="mt-1.5 text-[11px] text-slate-400">PNG/JPG, maks 2 MB</p>
            </div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Nama tampilan</label>
              <input className="input" defaultValue={creator.displayName} />
            </div>
            <div>
              <label className="label">Username</label>
              <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500">
                <span className="text-slate-400">sosiabuzz.jagoai.dev/</span>
                <span className="font-semibold text-slate-700">{creator.handle}</span>
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="label">Bio singkat</label>
              <textarea className="input min-h-[76px] resize-y" defaultValue={creator.bio} />
            </div>
          </div>
        </section>
      )}

      {/* ---------- DONASI ---------- */}
      {tab === 'donasi' && (
        <div className="space-y-6">
          <section className="card-gradient p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-[16px] font-bold text-slate-900">
              <CreditCard className="h-5 w-5 text-jago-600" /> Aturan donasi
            </h2>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Nominal minimum</label>
                <input
                  type="number"
                  className="input"
                  value={settings.minAmount}
                  onChange={(e) => updateSettings({ minAmount: Number(e.target.value) })}
                />
                <p className="mt-1.5 text-[11px] text-slate-400">
                  Saat ini {rupiah(settings.minAmount)}. JagoAI Pay membatasi minimum Rp10.000 di sisi gateway.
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

            <div className="mt-2 divide-y divide-slate-100">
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
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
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
                  {settings.bannedWords.length} kata aktif. Pesan tetap tersimpan utuh untuk audit, hanya tampilannya yang disensor.
                </p>
              </div>
            )}

            <div className="mt-5 rounded-xl border border-slate-200 p-3.5">
              <label className="label">Biaya layanan 5% ditanggung oleh</label>
              <div className="mt-1 grid gap-2 sm:grid-cols-2">
                {[
                  { id: 'creator', label: 'Kreator (saya)', note: 'Pendukung bayar nominal penuh' },
                  { id: 'supporter', label: 'Pendukung', note: 'Ditambahkan 5% ke tagihan' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => updateSettings({ serviceFeeBorneBy: opt.id })}
                    className={`rounded-xl border px-3.5 py-2.5 text-left transition
                      ${settings.serviceFeeBorneBy === opt.id
                        ? 'border-jago-500 bg-slate-50 ring-2 ring-jago-100'
                        : 'border-slate-200 hover:bg-slate-50'}`}
                  >
                    <p className="text-[12.5px] font-extrabold text-slate-900">{opt.label}</p>
                    <p className="text-[11px] text-slate-500">{opt.note}</p>
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="card-gradient p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-[16px] font-bold text-slate-900">
              <CreditCard className="h-5 w-5 text-jago-600" /> Metode pembayaran
            </h2>
            <p className="mt-1 text-[12px] text-slate-500">
              Disediakan oleh JagoAI Pay. QRIS mencakup OVO, ShopeePay, DANA, GoPay, dan m-banking.
            </p>
            <div className="mt-4 space-y-2">
              {PAYMENT_METHODS.map((m) => (
                <div
                  key={m.code}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-3 transition hover:border-slate-300"
                >
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-slate-100 to-white text-[10px] font-extrabold text-slate-500 shadow-sm">
                    {m.label.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-bold text-slate-900">{m.label}</p>
                    <p className="text-[11px] text-slate-500">{m.note}</p>
                  </div>
                  <span className="chip bg-emerald-50 text-emerald-700">Aktif</span>
                  <span className="hidden text-[11px] font-semibold text-slate-400 sm:inline">{m.fee}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ---------- NOTIFIKASI ---------- */}
      {tab === 'notifikasi' && (
        <section className="card-gradient p-4 sm:p-5">
          <h2 className="flex items-center gap-2 text-[16px] font-bold text-slate-900">
            <Bell className="h-5 w-5 text-jago-600" /> Notifikasi
          </h2>
          <div className="mt-2 divide-y divide-slate-100">
            <Toggle
              checked={settings.emailNotifications}
              onChange={(v) => updateSettings({ emailNotifications: v })}
              label="Notifikasi email"
              description="Ringkasan harian dukungan masuk."
            />
          </div>
          <div className="mt-4 rounded-2xl bg-gradient-to-br from-jago-50 to-white p-4">
            <p className="text-[11.5px] leading-relaxed text-slate-600">
              Suara alert, Text-to-Speech, dan animasi GIF diatur di halaman{' '}
              <Link to="/kreator/overlay" className="font-bold text-jago-700 hover:underline">
                Overlay Live
              </Link>
              .
            </p>
          </div>
        </section>
      )}

      {/* ---------- KEAMANAN ---------- */}
      {tab === 'keamanan' && (
        <div className="space-y-6">
          <section className="card-gradient p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-[16px] font-bold text-slate-900">
              <ShieldCheck className="h-5 w-5 text-emerald-600" /> Keamanan
            </h2>
            <div className="mt-3 space-y-2 text-[12.5px]">
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
                <span className="text-slate-600">Verifikasi 2 langkah</span>
                <span className="font-bold text-emerald-600">Aktif</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
                <span className="text-slate-600">Sesi aktif</span>
                <span className="font-bold text-slate-700">1 perangkat</span>
              </div>
            </div>
          </section>

          <section className="card-gradient border-rose-200 p-5">
            <h2 className="flex items-center gap-2 text-[16px] font-bold text-rose-700">
              <AlertTriangle className="h-5 w-5" /> Zona berbahaya
            </h2>
            <p className="mt-2 text-[12px] leading-relaxed text-slate-500">
              Reset semua data demo (donasi, pengaturan, antrean overlay) ke kondisi awal.
            </p>
            <button onClick={reset} className="btn-danger mt-3 w-full">
              <Trash2 className="h-4 w-4" /> Reset data demo
            </button>
          </section>
        </div>
      )}

      {/* Pintasan ke halaman yang mengatur sisanya */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-3.5">
        <Link to="/kreator/overlay" className="flex items-center gap-1.5 text-[12px] font-bold text-jago-700 hover:underline">
          <Sliders className="h-3.5 w-3.5" /> Atur tampilan & perilaku alert
        </Link>
        <span className="text-slate-300">·</span>
        <Link to="/kreator/target" className="flex items-center gap-1.5 text-[12px] font-bold text-jago-700 hover:underline">
          <LinkIcon className="h-3.5 w-3.5" /> Atur target dukungan
        </Link>
      </div>
    </div>
  )
}
