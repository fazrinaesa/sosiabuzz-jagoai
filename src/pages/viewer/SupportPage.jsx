import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ChevronLeft,
  Heart,
  Lock,
  Mail,
  ShieldCheck,
  AlertCircle,
  Loader2,
  User,
  MessageSquare,
  Wallet,
} from 'lucide-react'
import { useStore } from '../../store/StoreContext'
import { rupiah } from '../../lib/format'
import {
  MAX_MESSAGE,
  MAX_NAME,
  QUICK_AMOUNTS,
  validateDonation,
} from '../../lib/donationRules'
import { createCharge, isDemoMode, PaymentError } from '../../services/payments'
import Avatar from '../../components/Avatar'

const PRESET_MESSAGES = [
  'Semangat live-nya! 🔥',
  'Makasih ilmunya, bang!',
  'Traktir kopi buat ngoding ☕',
  'Request bahas RAG dong',
]

function FieldError({ children }) {
  if (!children) return null
  return (
    <p className="mt-1.5 flex items-start gap-1.5 text-[11.5px] font-semibold text-rose-600">
      <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
      {children}
    </p>
  )
}

export default function SupportPage() {
  const { handle } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { creator } = useStore()

  const presetAmount = Number(params.get('amount')) || 0
  const presetCoffee = params.get('preset') === 'coffee'
  const creatorHandle = handle || creator.handle

  const [amount, setAmount] = useState(presetCoffee ? 25_000 : presetAmount || 10_000)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [hideEmail, setHideEmail] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [isAdult, setIsAdult] = useState(false)

  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)

  const clearError = (key) => setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e))

  const submit = async (e) => {
    e.preventDefault()
    setSubmitError(null)

    const { ok, errors: errs } = validateDonation({
      amount,
      name,
      email,
      message,
      agreed,
      isAdult,
      isAnonymous: anonymous,
    })
    setErrors(errs)
    if (!ok) {
      // Arahkan mata pengguna ke field pertama yang bermasalah.
      const first = document.querySelector('[data-invalid="true"]')
      first?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    setSubmitting(true)
    try {
      const orderId = `don_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
      const returnUrl = `${window.location.origin}/${creatorHandle}/thank-you?payId=PAYID`
      const charge = await createCharge({
        orderId,
        amount,
        name: anonymous ? 'Anonim' : name.trim(),
        email: email.trim(),
        message: message.trim() || 'Tanpa pesan',
        isAnonymous: anonymous,
        hideEmail,
        creatorHandle,
        returnUrl,
      })

      // Simpan ringkasan supaya halaman hasil bisa menampilkannya
      sessionStorage.setItem(
        'sosiabuzz:lastDonation',
        JSON.stringify({
          orderId,
          payId: charge.payId,
          amount,
          name: anonymous ? 'Anonim' : name.trim(),
          message: message.trim() || 'Tanpa pesan',
          demo: !!charge.demo,
        }),
      )

      if (charge.checkoutUrl) {
        // Halaman bayar JagoAI Pay mengirim X-Frame-Options: SAMEORIGIN,
        // jadi tidak bisa di-iframe — kita alihkan tab sepenuhnya.
        // `PAYID` diganti backend dengan payId asli saat kembali.
        window.location.href = charge.checkoutUrl
        return
      }

      // Mode demo: belum ada backend, langsung ke halaman hasil.
      navigate(`/${creatorHandle}/thank-you?payId=${encodeURIComponent(charge.payId)}&demo=1`)
    } catch (err) {
      const msg =
        err instanceof PaymentError
          ? err.message
          : 'Terjadi kesalahan tak terduga. Coba lagi.'
      setSubmitError(msg)
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-lg items-center gap-3 px-4 py-3">
          <Link
            to={`/${creatorHandle}/tribe`}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100"
            aria-label="Kembali"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <p className="text-[13.5px] font-extrabold text-slate-900">Dukung kreator</p>
          <span className="ml-auto flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
            <Lock className="h-3 w-3" /> Aman
          </span>
        </div>
      </header>

      <form onSubmit={submit} className="mx-auto max-w-lg px-4 py-5" noValidate>
        {/* Kartu kreator */}
        <div className="mb-4 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
          <Avatar name={creator.displayName} emoji={creator.avatarEmoji} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-extrabold text-slate-900">{creator.displayName}</p>
            <p className="truncate text-[11.5px] text-slate-500">@{creatorHandle}</p>
          </div>
          <span className="chip bg-rose-50 text-rose-600">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" /> Live
          </span>
        </div>

        <div className="space-y-4">
          {/* ---- NOMINAL ---- */}
          <section className="card p-5" data-invalid={!!errors.amount}>
            <label className="label flex items-center gap-1.5">
              <Wallet className="h-3.5 w-3.5 text-jago-500" /> Nominal
            </label>

            <div className="mb-3 grid grid-cols-3 gap-2">
              {QUICK_AMOUNTS.map((amt) => {
                const active = amount === amt
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      setAmount(amt)
                      clearError('amount')
                    }}
                    className={`rounded-xl border px-2 py-3 text-[12.5px] font-extrabold transition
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
                  clearError('amount')
                }}
                placeholder="0"
                aria-label="Nominal donasi"
                className="input !pl-9 !text-[15px] !font-bold"
              />
            </div>
            <FieldError>{errors.amount}</FieldError>
          </section>

          {/* ---- PESAN ---- */}
          <section className="card p-5" data-invalid={!!errors.message}>
            <div className="mb-1.5 flex items-end justify-between">
              <label className="label !mb-0 flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5 text-jago-500" /> Pesan
              </label>
              <span className="text-[10.5px] font-semibold text-slate-500">
                {message.length} / {MAX_MESSAGE}
              </span>
            </div>
            <textarea
              value={message}
              onChange={(e) => {
                setMessage(e.target.value.slice(0, MAX_MESSAGE))
                clearError('message')
              }}
              placeholder="Tulis sesuatu yang bikin kreator semangat…"
              aria-label="Pesan untuk kreator"
              className="input min-h-[84px] resize-y"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PRESET_MESSAGES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setMessage(p)}
                  className="rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-jago-300 hover:bg-jago-50 hover:text-jago-700"
                >
                  {p}
                </button>
              ))}
            </div>
            <FieldError>{errors.message}</FieldError>
          </section>

          {/* ---- IDENTITAS ---- */}
          <section className="card p-5">
            <label className="label flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-jago-500" /> Nama Anda
            </label>
            <input
              value={anonymous ? 'Anonim' : name}
              onChange={(e) => {
                setName(e.target.value.slice(0, MAX_NAME))
                clearError('name')
              }}
              disabled={anonymous}
              placeholder="Nama atau username"
              data-invalid={!!errors.name}
              className={`input ${anonymous ? '!bg-slate-50 !text-slate-400' : ''}`}
            />
            <FieldError>{errors.name}</FieldError>

            <label className="mt-2.5 flex cursor-pointer items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5">
              <input
                type="checkbox"
                checked={anonymous}
                onChange={(e) => {
                  setAnonymous(e.target.checked)
                  clearError('name')
                }}
                className="h-4 w-4 rounded border-slate-300 accent-jago-600"
              />
              <span className="text-[12.5px] font-semibold text-slate-600">Anonim</span>
            </label>

            {/* EMAIL — wajib, sama seperti SociaBuzz */}
            <label className="label mt-4 flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-jago-500" /> Email Anda
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                clearError('email')
              }}
              placeholder="nama@email.com"
              autoComplete="email"
              data-invalid={!!errors.email}
              className="input"
            />
            <FieldError>{errors.email}</FieldError>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
              Dipakai untuk bukti pembayaran dan menghubungimu jika ada kendala.
            </p>

            <label className="mt-2.5 flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={hideEmail}
                onChange={(e) => setHideEmail(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-jago-600"
              />
              <span className="text-[12px] leading-relaxed text-slate-600">
                Sembunyikan email saya dari {creator.displayName}
              </span>
            </label>
          </section>

          {/* ---- PERNYATAAN ---- */}
          <section className="card p-5">
            <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div className="min-w-0">
                <p className="text-[11.5px] font-bold text-slate-700">Sebelum melanjutkan</p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
                  Donasi diproses lewat QRIS. Dana tidak dapat dikembalikan setelah pembayaran
                  berhasil.
                </p>
              </div>
            </div>

            <label className="mt-3 flex cursor-pointer items-start gap-2.5" data-invalid={!!errors.agreed}>
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => {
                  setAgreed(e.target.checked)
                  clearError('agreed')
                }}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-jago-600"
              />
              <span className="text-[11.5px] leading-relaxed text-slate-600">
                Dengan ini saya menyatakan transaksi ini murni dukungan saya untuk{' '}
                <b>{creator.displayName}</b>, tidak dapat dikembalikan, bukan untuk transaksi
                komersial, bukan untuk aktivitas ilegal apa pun.
              </span>
            </label>
            <FieldError>{errors.agreed}</FieldError>

            <label className="mt-2.5 flex cursor-pointer items-start gap-2.5" data-invalid={!!errors.isAdult}>
              <input
                type="checkbox"
                checked={isAdult}
                onChange={(e) => {
                  setIsAdult(e.target.checked)
                  clearError('isAdult')
                }}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-jago-600"
              />
              <span className="text-[11.5px] leading-relaxed text-slate-600">
                Saya berusia 18 tahun atau lebih
              </span>
            </label>
            <FieldError>{errors.isAdult}</FieldError>
          </section>

          {/* ---- RINGKASAN + SUBMIT ---- */}
          <div className="card p-5">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-slate-500">Nominal dukungan</span>
              <span className="font-extrabold text-slate-900">{rupiah(amount || 0)}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[12px]">
              <span className="text-slate-500">Biaya tambahan untuk kamu</span>
              <span className="font-semibold text-emerald-600">Rp0</span>
            </div>

            {submitError && (
              <div className="mt-3 flex items-start gap-2 rounded-xl bg-rose-50 px-3 py-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <p className="text-[11.5px] leading-relaxed text-rose-700">{submitError}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-accent mt-4 w-full !py-3.5 !text-[14.5px]"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Memproses…
                </>
              ) : (
                <>
                  <Heart className="h-4 w-4" /> Lanjut ke pembayaran
                </>
              )}
            </button>

            <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <Lock className="h-3 w-3" /> Pembayaran diproses aman oleh JagoAI Pay
            </p>

            {isDemoMode && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[10.5px] leading-relaxed text-amber-800">
                <b>Mode demo:</b> backend belum tersambung, jadi halaman pembayaran asli belum
                muncul. Isi <code className="rounded bg-white px-1">VITE_API_BASE_URL</code> untuk
                mengaktifkan QRIS asli.
              </p>
            )}
          </div>
        </div>
      </form>
    </div>
  )
}
