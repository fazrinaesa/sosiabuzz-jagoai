import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import {
  ChevronLeft,
  Heart,
  Lock,
  Check,
  Copy,
  Clock,
  Info,
  QrCode,
  Smartphone,
  Building2,
  Sparkles,
  Loader2,
  ArrowRight,
} from 'lucide-react'
import { useStore } from '../../store/StoreContext'
import { PAYMENT_METHODS, PRESET_MESSAGES, QUICK_AMOUNTS } from '../../lib/mockData'
import { rupiah, relativeUntil } from '../../lib/format'
import Avatar from '../../components/Avatar'

const METHOD_ICONS = { qris: QrCode, ovo: Smartphone, shopeepay: Smartphone, bank: Building2 }

function StepDots({ step }) {
  return (
    <div className="flex items-center justify-center gap-1.5">
      {[1, 2, 3].map((n) => (
        <span
          key={n}
          className={`h-1.5 rounded-full transition-all ${
            n === step ? 'w-6 bg-jago-600' : n < step ? 'w-1.5 bg-jago-300' : 'w-1.5 bg-slate-200'
          }`}
        />
      ))}
    </div>
  )
}

export default function SupportPage() {
  const { handle } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { creator, settings, createDonation, claimPaid } = useStore()

  const presetAmount = Number(params.get('amount')) || 0
  const presetCoffee = params.get('preset') === 'coffee'

  const [step, setStep] = useState(1)
  const [amount, setAmount] = useState(presetCoffee ? 25_000 : presetAmount || 10_000)
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [method, setMethod] = useState('QRIS')
  const [errors, setErrors] = useState({})
  const [donation, setDonation] = useState(null)
  const [paid, setPaid] = useState(false)
  const [copied, setCopied] = useState(false)
  const [countdown, setCountdown] = useState('15:00')
  // Deadline is stamped when the viewer submits the form (an event), never
  // during render, so the value stays stable across re-renders.
  const [expiresAt, setExpiresAt] = useState(null)

  // Tick the countdown while the payment step is open.
  useEffect(() => {
    if (!expiresAt) return
    const t = setInterval(() => setCountdown(relativeUntil(expiresAt)), 1000)
    return () => clearInterval(t)
  }, [expiresAt])

  const finalAmount = amount

  const validate = () => {
    const e = {}
    if (!finalAmount || finalAmount < settings.minAmount) {
      e.amount = `Nominal minimum ${rupiah(settings.minAmount)}`
    }
    if (settings.requireName && !anonymous && !name.trim()) e.name = 'Nama wajib diisi'
    if (name.length > 40) e.name = 'Nama maksimal 40 karakter'
    if (message.length > 200) e.message = 'Pesan maksimal 200 karakter'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const goToPayment = () => {
    if (!validate()) return
    const d = createDonation({
      name: anonymous ? 'Anonim' : name.trim(),
      amount: finalAmount,
      message: message.trim() || 'Tanpa pesan',
      isAnonymous: anonymous,
      method: method === 'TRANSFER' ? 'Transfer Manual' : 'QRIS',
    })
    setDonation(d)
    setExpiresAt(new Date(Date.now() + 15 * 60_000).toISOString())
    setStep(2)
  }

  // Simulate the QRIS payment landing (in production this is the webhook)
  const simulatePaid = () => {
    // Mirrors what the `charge.paid` webhook does in production.
    if (donation) claimPaid(donation.id)
    setPaid(true)
    setTimeout(() => setStep(3), 600)
  }

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(donation?.id ?? '')
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      /* ignore */
    }
  }

  const qrValue = `https://pay.jagoai.dev/pay/${donation?.id ?? 'preview'}?amount=${finalAmount}`

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-lg items-center gap-3 px-4 py-3">
          <button
            onClick={() => (step > 1 ? setStep(step - 1) : navigate(`/${handle || creator.handle}/tribe`))}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100"
            aria-label="Kembali"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <p className="text-[13.5px] font-extrabold text-slate-900">
            {step === 1 && 'Dukung kreator'}
            {step === 2 && 'Selesaikan pembayaran'}
            {step === 3 && 'Terima kasih!'}
          </p>
          <div className="ml-auto">
            <StepDots step={step} />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-lg px-4 py-5">
        {/* Creator strip */}
        <div className="mb-5 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
          <Avatar name={creator.displayName} emoji={creator.avatarEmoji} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-extrabold text-slate-900">{creator.displayName}</p>
            <p className="truncate text-[11.5px] text-slate-500">@{handle || creator.handle}</p>
          </div>
          <span className="chip bg-rose-50 text-rose-600">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" /> Live
          </span>
        </div>

        {/* ---------------- STEP 1 ---------------- */}
        {step === 1 && (
          <div className="space-y-4 animate-float-in">
            {/* Amount */}
            <section className="card p-5">
              <label className="label">Pilih nominal</label>
              <div className="mb-3.5 grid grid-cols-3 gap-2">
                {QUICK_AMOUNTS.map((amt) => {
                  const active = amount === amt
                  return (
                    <button
                      key={amt}
                      onClick={() => {
                        setAmount(amt)
                        setErrors((e) => ({ ...e, amount: undefined }))
                      }}
                      className={`rounded-xl border px-2 py-3 text-[13px] font-extrabold transition
                        ${
                          active
                            ? 'border-jago-500 bg-jago-50 text-jago-700 ring-2 ring-jago-100'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-jago-300 hover:bg-jago-50/60'
                        }`}
                    >
                      {rupiah(amt, { compact: true })}
                    </button>
                  )
                })}
              </div>

              <div>
                <label className="label">Atau nominal lain</label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                    Rp
                  </span>
                  <input
                    inputMode="numeric"
                    value={amount ? Number(amount).toLocaleString('id-ID') : ''}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, '')
                      setAmount(raw ? Number(raw) : 0)
                      setErrors((er) => ({ ...er, amount: undefined }))
                    }}
                    placeholder="0"
                    className="input !pl-9 !text-[15px] !font-bold"
                  />
                </div>
                {errors.amount && (
                  <p className="mt-1.5 text-[11.5px] font-semibold text-rose-600">{errors.amount}</p>
                )}
              </div>

              {settings.acceptMessage && (
                <div className="mt-4">
                  <div className="mb-1.5 flex items-end justify-between">
                    <label className="label !mb-0">Pesan untuk kreator</label>
                    <span className="text-[10.5px] font-semibold text-slate-500">
                      {message.length}/200
                    </span>
                  </div>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value.slice(0, 200))}
                    placeholder="Tulis sesuatu yang bikin kreator semangat…"
                    className="input min-h-[84px] resize-y"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {PRESET_MESSAGES.map((p) => (
                      <button
                        key={p}
                        onClick={() => setMessage(p)}
                        className="rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-jago-300 hover:bg-jago-50 hover:text-jago-700"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Identity */}
            <section className="card p-5">
              <label className="label">Nama kamu</label>
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setErrors((er) => ({ ...er, name: undefined }))
                }}
                disabled={anonymous}
                placeholder="Nama atau username"
                className={`input ${anonymous ? '!bg-slate-50 !text-slate-400' : ''}`}
              />
              {errors.name && (
                <p className="mt-1.5 text-[11.5px] font-semibold text-rose-600">{errors.name}</p>
              )}

              <label className="mt-3 flex cursor-pointer items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={anonymous}
                  onChange={(e) => setAnonymous(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-jago-600"
                />
                <span className="text-[12.5px] font-semibold text-slate-600">
                  Kirim sebagai anonim
                </span>
              </label>
            </section>

            {/* Method */}
            <section className="card p-5">
              <label className="label">Metode pembayaran</label>
              <div className="space-y-2">
                {PAYMENT_METHODS.map((m) => {
                  const Icon = METHOD_ICONS[m.icon] ?? QrCode
                  const active = method === m.code
                  return (
                    <button
                      key={m.code}
                      onClick={() => setMethod(m.code)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition
                        ${
                          active
                            ? 'border-jago-500 bg-jago-50 ring-2 ring-jago-100'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                      <div
                        className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg transition
                          ${active ? 'bg-jago-600 text-white' : 'bg-slate-100 text-slate-600'}`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-extrabold text-slate-900">{m.label}</p>
                        <p className="text-[11px] text-slate-500">{m.note}</p>
                      </div>
                      <span className="text-[10.5px] font-bold text-emerald-600">
                        {m.code === 'TRANSFER' ? 'Manual' : 'Tanpa biaya'}
                      </span>
                      {active && <Check className="h-4 w-4 shrink-0 text-jago-600" />}
                    </button>
                  )
                })}
              </div>
            </section>

            {/* Summary */}
            <div className="card p-5">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-slate-500">Nominal dukungan</span>
                <span className="font-extrabold text-slate-900">{rupiah(finalAmount || 0)}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[12px]">
                <span className="text-slate-500">Biaya tambahan untuk kamu</span>
                <span className="font-semibold text-emerald-600">Rp0</span>
              </div>
              <p className="mt-1 text-[10.5px] leading-relaxed text-slate-400">
                Kreator menerima penuh nominal dukunganmu.
              </p>
              <div className="mt-3 flex items-center justify-between border-t border-dashed border-slate-200 pt-3">
                <span className="text-[13px] font-bold text-slate-700">Total bayar</span>
                <span className="text-lg font-extrabold text-jago-700">
                  {rupiah(finalAmount || 0)}
                </span>
              </div>

              <button onClick={goToPayment} className="btn-accent mt-4 w-full !py-3.5 !text-[14.5px]">
                <Heart className="h-4 w-4" /> Lanjut ke pembayaran
              </button>
              <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                <Lock className="h-3 w-3" /> Transaksi dienkripsi & diproses JagoAI Pay
              </p>
            </div>
          </div>
        )}

        {/* ---------------- STEP 2 ---------------- */}
        {step === 2 && donation && (
          <div className="space-y-4 animate-float-in">
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-5 py-3">
                <span className="flex items-center gap-1.5 text-[12px] font-extrabold text-slate-700">
                  <Clock className="h-3.5 w-3.5 text-amber-600" /> Bayar dalam{" "}
                  <span className="font-mono tabular-nums text-amber-700">{countdown}</span>
                </span>
                <span className="chip bg-jago-50 text-jago-700">{donation.method}</span>
              </div>

              <div className="px-5 py-6 text-center">
                <p className="text-[12px] font-semibold text-slate-500">Total pembayaran</p>
                <p className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
                  {rupiah(donation.amount)}
                </p>
                <p className="mt-1 text-[11.5px] text-slate-400">
                  ID: <span className="font-mono">{donation.id}</span>
                </p>

                {/* QR */}
                <div className="mx-auto mt-5 w-fit rounded-2xl border-2 border-slate-900/5 bg-white p-4 shadow-soft">
                  <QRCodeSVG
                    value={qrValue}
                    size={196}
                    level="M"
                    bgColor="#ffffff"
                    fgColor="#131e3d"
                    includeMargin={false}
                  />
                  <div className="mt-3 flex items-center justify-center gap-1.5">
                    <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                      QRIS
                    </span>
                    <span className="text-[10px] font-bold text-slate-500">
                      Satu QR untuk semua e-wallet
                    </span>
                  </div>
                </div>

                <p className="mx-auto mt-4 max-w-[280px] text-[11.5px] leading-relaxed text-slate-500">
                  Buka aplikasi <b>OVO, ShopeePay, DANA, GoPay</b> atau m-banking, lalu scan QR di
                  atas.
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
                  {['OVO', 'ShopeePay', 'DANA', 'GoPay', 'm-Banking'].map((w) => (
                    <span
                      key={w}
                      className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-500"
                    >
                      {w}
                    </span>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-4">
                <div className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <p className="text-[11.5px] leading-relaxed text-slate-600">
                    <b>Penting:</b> memindai QR belum berarti pembayaran berhasil. Alert akan
                    tampil setelah pembayaran terverifikasi.
                  </p>
                </div>
              </div>
            </section>

            {/* Simulation panel — prototype only */}
            <section className="rounded-2xl border border-dashed border-jago-300 bg-jago-50/60 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-jago-700">
                <Sparkles className="h-3.5 w-3.5" /> Mode prototipe
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-slate-600">
                Di produksi, tombol ini tidak ada — status berubah otomatis lewat webhook{' '}
                <code className="rounded bg-white px-1 py-0.5 text-[10.5px]">charge.paid</code>.
              </p>
              <button onClick={simulatePaid} className="btn-primary mt-3 w-full !py-2.5 !text-[12.5px]">
                <Loader2 className="h-3.5 w-3.5" /> Simulasikan pembayaran berhasil
              </button>
            </section>

            <button
              onClick={copyId}
              className="btn-ghost w-full !py-2.5 !text-[12px]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'ID tersalin' : 'Salin ID pembayaran'}
            </button>
          </div>
        )}

        {/* ---------------- STEP 3 ---------------- */}
        {step === 3 && donation && (
          <div className="card overflow-hidden text-center animate-float-in">
            <div className="bg-gradient-to-b from-emerald-50 to-white px-6 py-8">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-200">
                <Check className="h-8 w-8" strokeWidth={3} />
              </div>
              <h2 className="mt-4 text-xl font-extrabold text-slate-900">
                {paid ? 'Pembayaran diterima!' : 'Menunggu verifikasi'}
              </h2>
              <p className="mx-auto mt-1.5 max-w-[300px] text-[12.5px] leading-relaxed text-slate-500">
                {paid
                  ? 'Donasi kamu sudah masuk. Alert akan tampil di live setelah moderator memverifikasi.'
                  : 'Pembayaran sedang dicek moderator. Biasanya kurang dari 2 menit.'}
              </p>
            </div>

            <div className="border-t border-slate-100 px-6 py-5 text-left">
              <div className="space-y-2.5 text-[12.5px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">Nominal</span>
                  <span className="font-extrabold text-slate-900">{rupiah(donation.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Nama</span>
                  <span className="font-semibold text-slate-800">{donation.name}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="shrink-0 text-slate-500">Pesan</span>
                  <span className="text-right text-slate-800">{donation.message}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">ID</span>
                  <span className="font-mono text-[11px] text-slate-500">{donation.id}</span>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-slate-50 px-3.5 py-3">
                <p className="text-[11.5px] leading-relaxed text-slate-600">
                  💡 <b>Simpan halaman ini.</b> Kamu bisa cek status donasi kapan saja.
                </p>
              </div>

              <div className="mt-4 flex gap-2">
                <Link
                  to={`/${handle || creator.handle}/tribe`}
                  className="btn-ghost flex-1 !text-[12px]"
                >
                  Kembali ke profil
                </Link>
                <Link
                  to={`/${handle || creator.handle}/support`}
                  onClick={() => {
                    setStep(1)
                    setPaid(false)
                    setDonation(null)
                    setMessage('')
                  }}
                  className="btn-primary flex-1 !text-[12px]"
                >
                  Dukung lagi <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
