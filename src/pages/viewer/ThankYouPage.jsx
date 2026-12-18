import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  Check,
  Clock,
  XCircle,
  Loader2,
  ArrowRight,
  RefreshCw,
  Receipt,
} from 'lucide-react'
import { useStore } from '../../store/StoreContext'
import { rupiah } from '../../lib/format'
import { STATUS, getChargeStatus, isFinalStatus, isPrematureFail, PaymentError } from '../../services/payments'
import { api } from '../../lib/api'

const POLL_MS = 3000

function readSummary() {
  try {
    return JSON.parse(sessionStorage.getItem('sosiabuzz:lastDonation') || 'null')
  } catch {
    return null
  }
}

export default function ThankYouPage() {
  const { handle } = useParams()
  const [params] = useSearchParams()
  const { creator } = useStore()

  const creatorHandle = handle || creator.handle
  const payId = params.get('payId')
  const demo = params.get('demo') === '1'

  const [summary] = useState(readSummary)
  const [status, setStatus] = useState(STATUS.PENDING)
  const [charge, setCharge] = useState(null)
  const [error, setError] = useState(null)
  // Tagihan tidak ada / payId hilang: berhenti memutar, tampilkan pesan jelas.
  const [fatal, setFatal] = useState(!payId)

  // FAILED dini: QR masih hidup, jadi polling jangan berhenti — penonton
  // mungkin masih membayar dan statusnya bisa berubah jadi PAID.
  const premature = isPrematureFail({ status, ...charge })

  // Poll status pembayaran sampai final.
  useEffect(() => {
    if (fatal || !payId || (isFinalStatus(status) && !premature)) return

    let cancelled = false
    let timer

    const tick = async () => {
      try {
        const res = summary?.payId === payId && summary?.donationId
          ? await api.donationStatus(summary.donationId).then(({ data }) => ({
              ...data,
              status: { verified: STATUS.PAID, pending: STATUS.PENDING, review: STATUS.REVIEW, rejected: STATUS.REJECTED, expired: STATUS.EXPIRED }[data.status] || data.status?.toUpperCase(),
            }))
          : await getChargeStatus(payId)
        if (cancelled) return
        setStatus(res.status)
        setCharge(res)
        setError(null)
        if (!isFinalStatus(res.status) || isPrematureFail(res)) timer = setTimeout(tick, POLL_MS)
      } catch (err) {
        if (cancelled) return
        setError(err instanceof PaymentError ? err.message : 'Gagal memeriksa status.')
        // not_found = tagihan memang tidak ada. Berhenti memutar; percuma
        // mengulang. Error lain (jaringan) tetap dicoba lagi.
        if (err instanceof PaymentError && err.code === 'not_found') {
          setFatal(true)
          return
        }
        if (!(err instanceof PaymentError) || err.retryable) {
          timer = setTimeout(tick, POLL_MS * 2)
        }
      }
    }

    tick()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
<<<<<<< HEAD
  }, [payId, status, premature, summary?.payId, summary?.donationId])
=======
  }, [payId, status, premature, fatal])
>>>>>>> main

  const view = useMemo(() => {
    // payId hilang atau tagihan tidak ada → jangan pura-pura masih menunggu.
    if (fatal) {
      return {
        icon: XCircle,
        ring: 'bg-slate-400 shadow-slate-200',
        title: 'Tagihan tidak ditemukan',
        desc: 'Tautan ini tidak terhubung ke tagihan mana pun. Kalau kamu sudah membayar, simpan bukti bayar dan hubungi kreator.',
        tone: 'from-slate-50',
      }
    }

    // Didahulukan: FAILED tapi masa bayar belum habis → jangan bilang gagal.
    if (premature) {
      return {
        icon: Clock,
        ring: 'bg-amber-500 shadow-amber-200',
        title: 'Pembayaran belum terdeteksi',
        desc: 'Kalau kamu sudah membayar, statusnya menyusul otomatis. QR pembayaran masih berlaku sampai batas waktu di bawah.',
        tone: 'from-amber-50',
      }
    }

    switch (status) {
      case STATUS.PAID:
        return {
          icon: Check,
          ring: 'bg-emerald-500 shadow-emerald-200',
          title: 'Terima kasih!',
          desc: 'Donasimu sudah diterima. Alert akan tampil di layar live kreator.',
          tone: 'from-emerald-50',
        }
      case STATUS.EXPIRED:
        return {
          icon: Clock,
          ring: 'bg-amber-500 shadow-amber-200',
          title: 'Waktu pembayaran habis',
          desc: 'Tagihan ini sudah kedaluwarsa. Kamu bisa membuat donasi baru.',
          tone: 'from-amber-50',
        }
      case STATUS.FAILED:
      case STATUS.REJECTED:
        return {
          icon: XCircle,
          ring: 'bg-rose-500 shadow-rose-200',
          title: 'Pembayaran gagal',
          desc: 'Pembayaran tidak berhasil diproses. Silakan coba lagi.',
          tone: 'from-rose-50',
        }
      case STATUS.REVIEW:
        return {
          icon: Clock,
          ring: 'bg-sky-500 shadow-sky-200',
          title: 'Menunggu verifikasi',
          desc: 'Pembayaranmu sedang dicek oleh kreator.',
          tone: 'from-sky-50',
        }
      default:
        return {
          icon: Clock,
          ring: 'bg-slate-400 shadow-slate-200',
          title: 'Menunggu pembayaran',
          desc: 'Kami sedang memeriksa status pembayaranmu. Halaman ini menyegarkan otomatis.',
          tone: 'from-slate-50',
        }
    }
  }, [status, premature, fatal])

  const Icon = view.icon
  const isPending = !fatal && (!isFinalStatus(status) || premature)

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-lg px-4 py-8">
        <div className="card overflow-hidden">
          <div className={`bg-gradient-to-b ${view.tone} to-white px-6 py-8 text-center`}>
            <div
              className={`mx-auto grid h-16 w-16 place-items-center rounded-full text-white shadow-lg ${view.ring}`}
            >
              {isPending ? (
                <Loader2 className="h-7 w-7 animate-spin" strokeWidth={3} />
              ) : (
                <Icon className="h-8 w-8" strokeWidth={3} />
              )}
            </div>

            <h1 className="mt-4 text-xl font-extrabold text-slate-900">{view.title}</h1>
            <p className="mx-auto mt-1.5 max-w-[320px] text-[12.5px] leading-relaxed text-slate-500">
              {view.desc}
            </p>

            {isPending && (
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-slate-500 shadow-sm">
                <RefreshCw className="h-3 w-3 animate-spin" /> memeriksa otomatis…
              </span>
            )}
          </div>

          {(summary || payId) && (
            <div className="border-t border-slate-100 px-6 py-5">
              <p className="mb-3 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                <Receipt className="h-3.5 w-3.5" /> Rincian donasi
              </p>
              <dl className="space-y-2.5 text-[12.5px]">
                {summary?.amount != null && (
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Nominal</dt>
                    <dd className="font-extrabold text-slate-900">{rupiah(summary.amount)}</dd>
                  </div>
                )}
                {summary?.name && (
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Nama</dt>
                    <dd className="font-semibold text-slate-800">{summary.name}</dd>
                  </div>
                )}
                {summary?.message && (
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-slate-500">Pesan</dt>
                    <dd className="max-w-[60%] text-right leading-relaxed break-words text-slate-800">{summary.message}</dd>
                  </div>
                )}
                {payId && (
                  <div className="flex justify-between">
                    <dt className="text-slate-500">ID pembayaran</dt>
                    <dd className="max-w-[55%] truncate font-mono text-[11.5px] font-semibold text-slate-700" title={payId}>{payId}</dd>
                  </div>
                )}
              </dl>

              {error && (
                <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2.5 text-[11px] leading-relaxed text-amber-900">
                  {error}
                  {fatal ? '' : ' Mencoba lagi…'}
                </p>
              )}

              {premature && (
                <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2.5 text-[11px] leading-relaxed text-amber-900">
                  <b>Status belum final.</b> Layanan pembayaran menandai tagihan ini gagal lebih
                  cepat dari masa berlakunya. QR-nya masih bisa dibayar
                  {charge?.expiresAt
                    ? ` sampai ${new Date(charge.expiresAt).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                        timeZone: 'Asia/Jakarta',
                      })} WIB`
                    : ''}
                  . Simpan halaman ini atau buka lagi QR-nya.
                </p>
              )}

              {premature && charge?.checkoutUrl && (
                <a
                  href={charge.checkoutUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary mt-3 w-full !text-[12px]"
                >
                  Buka lagi halaman pembayaran <ArrowRight className="h-3.5 w-3.5" />
                </a>
              )}

              {demo && (
                <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2.5 text-[11px] leading-relaxed text-amber-900">
                  <b>Mode demo:</b> status ini disimulasikan. Dengan backend aktif, status diambil
                  langsung dari JagoAI Pay.
                </p>
              )}
            </div>
          )}

          <div className="flex gap-2 border-t border-slate-100 px-6 py-4">
            <Link to={`/${creatorHandle}/tribe`} className="btn-ghost flex-1 !text-[12px]">
              Kembali ke profil
            </Link>
            <Link to={`/${creatorHandle}/support`} className="btn-primary flex-1 !text-[12px]">
              Dukung lagi <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <p className="mt-4 text-center text-[11px] text-slate-400">
          Pembayaran diproses oleh JagoAI Pay · QRIS
        </p>
      </div>
    </div>
  )
}
