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
  Sparkles,
} from 'lucide-react'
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
        {description && (
          <span className="mt-0.5 block text-[12px] leading-relaxed text-slate-500">
            {description}
          </span>
        )}
      </span>
    </label>
  )
}

export default function CreatorSettings() {
  const { creator, settings, updateSettings, reset } = useStore()
  const [saved, setSaved] = useState(false)

  const save = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Pengaturan</h1>
          <p className="mt-1 text-sm text-slate-500">
            Atur halaman donasi, verifikasi, dan tampilan overlay.
          </p>
        </div>
        <button onClick={save} className="btn-primary">
          {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {saved ? 'Tersimpan' : 'Simpan perubahan'}
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Profile */}
          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <User className="h-4 w-4 text-jago-600" /> Profil kreator
            </h2>
            <div className="mt-4 flex items-center gap-4">
              <Avatar name={creator.displayName} emoji={creator.avatarEmoji} size="xl" />
              <div>
                <button className="btn-ghost !py-1.5 !text-[12px]">Ganti avatar</button>
                <p className="mt-1.5 text-[11px] text-slate-400">PNG/JPG, maks 2 MB</p>
              </div>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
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

          {/* Donation rules */}
          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <CreditCard className="h-4 w-4 text-jago-600" /> Aturan donasi
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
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
                    className={`rounded-xl border px-3.5 py-2.5 text-left transition
                      ${settings.serviceFeeBorneBy === opt.id
                        ? 'border-jago-500 bg-jago-50 ring-2 ring-jago-100'
                        : 'border-slate-200 hover:bg-slate-50'}`}
                  >
                    <p className="text-[12.5px] font-extrabold text-slate-900">{opt.label}</p>
                    <p className="text-[11px] text-slate-500">{opt.note}</p>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Overlay behaviour — PRD F-12 */}
          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Sparkles className="h-4 w-4 text-jago-600" /> Perilaku alert overlay
            </h2>
            <p className="mt-1 text-[12px] text-slate-500">
              Pengaturan ini menentukan bagaimana alert tampil saat live.
            </p>

            <div className="mt-2 divide-y divide-slate-100">
              <Toggle
                checked={settings.soundEnabled}
                onChange={(v) => updateSettings({ soundEnabled: v })}
                label="Suara alert"
                description="Bunyikan efek suara setiap alert muncul."
              />
              <Toggle
                checked={settings.ttsEnabled}
                onChange={(v) => updateSettings({ ttsEnabled: v })}
                label="Bacakan pesan (Text-to-Speech)"
                description="Pesan pendukung dibacakan otomatis oleh suara sintetis."
              />
              <Toggle
                checked={settings.gifEnabled}
                onChange={(v) => updateSettings({ gifEnabled: v })}
                label="Animasi GIF"
                description="Tampilkan animasi pada alert."
              />
            </div>

            {settings.ttsEnabled && (
              <div className="mt-3">
                <label className="label">TTS hanya untuk dukungan minimal</label>
                <input
                  type="number"
                  className="input"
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

            <div className="mt-4">
              <label className="label">Durasi tampil alert</label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={3}
                  max={30}
                  value={settings.alertDuration}
                  onChange={(e) => updateSettings({ alertDuration: Number(e.target.value) })}
                  className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-slate-200 accent-jago-600"
                />
                <span className="w-14 shrink-0 text-right text-[12.5px] font-extrabold text-slate-900">
                  {settings.alertDuration}s
                </span>
              </div>
            </div>
          </section>

          {/* Payment */}
          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <CreditCard className="h-4 w-4 text-jago-600" /> Metode pembayaran
            </h2>
            <p className="mt-1 text-[12px] text-slate-500">
              Disediakan oleh JagoAI Pay. QRIS mencakup OVO, ShopeePay, DANA, GoPay, dan m-banking.
            </p>
            <div className="mt-4 space-y-2">
              {PAYMENT_METHODS.map((m) => (
                <div
                  key={m.code}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-3"
                >
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-[10px] font-extrabold text-slate-500">
                    {m.label.slice(0, 2).toUpperCase()}
                  </div>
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

        {/* Sidebar */}
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Bell className="h-4 w-4 text-sawer-500" /> Notifikasi
            </h2>
            <div className="mt-2 divide-y divide-slate-100">
              <Toggle
                checked={settings.soundEnabled}
                onChange={(v) => updateSettings({ soundEnabled: v })}
                label="Suara alert"
                description="Bunyikan nada saat donasi terverifikasi."
              />
              <Toggle
                checked
                onChange={() => {}}
                label="Notifikasi email"
                description="Ringkasan harian dukungan masuk."
              />
            </div>
          </section>

          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-emerald-600" /> Keamanan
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

          <section className="card border-rose-200 p-5">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-rose-700">
              <AlertTriangle className="h-4 w-4" /> Zona berbahaya
            </h2>
            <p className="mt-2 text-[12px] leading-relaxed text-slate-500">
              Reset semua data demo (donasi, pengaturan, antrean overlay) ke kondisi awal.
            </p>
            <button onClick={reset} className="btn-danger mt-3 w-full">
              <Trash2 className="h-4 w-4" /> Reset data demo
            </button>
          </section>
        </div>
      </div>
    </div>
  )
}
