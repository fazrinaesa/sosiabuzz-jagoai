import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft, Lock } from 'lucide-react'
import { useStore } from '../../../store/StoreContext'
import { validateDonation } from '../../../lib/donationRules'
import { createCharge, createManualCharge, submitTransferProof, PaymentError } from '../../../services/payments'
import Avatar from '../../../components/Avatar'
import DonationForm from './DonationForm'
import SummaryCard from './SummaryCard'
import StickySubmitBar from './StickySubmitBar'
import ManualTransferCard from './ManualTransferCard'
import { api } from '../../../lib/api'

const INITIAL = {
  amount: 10_000,
  name: '',
  email: '',
  message: '',
  anonymous: false,
  hideEmail: false,
  agreed: false,
  isAdult: false,
  mediaFile: null,
}

export default function SupportPage() {
  const { handle } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { creator, apiEnabled } = useStore()

  const creatorHandle = handle || creator.handle
  const presetAmount = Number(params.get('amount')) || 0
  const presetCoffee = params.get('preset') === 'coffee'

  const [form, setForm] = useState({
    ...INITIAL,
    amount: presetCoffee ? 25_000 : presetAmount || INITIAL.amount,
  })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [manualCharge, setManualCharge] = useState(null)
  const [proofing, setProofing] = useState(false)

  /** Patch form sekaligus bersihkan error pada field yang disentuh. */
  const set = useCallback((patch) => {
    setForm((f) => ({ ...f, ...patch }))
    setErrors((e) => {
      const hit = Object.keys(patch).filter((k) => e[k])
      if (!hit.length) return e
      const next = { ...e }
      hit.forEach((k) => delete next[k])
      return next
    })
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    setSubmitError(null)

    const { ok, errors: errs } = validateDonation(form)
    setErrors(errs)
    if (!ok) {
      document
        .querySelector('[data-invalid="true"]')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    const displayName = form.anonymous ? 'Anonim' : form.name.trim()
    const finalMessage = form.message.trim() || 'Tanpa pesan'
    const orderId = `don_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

    const payload = {
      orderId,
      amount: form.amount,
      name: displayName,
      email: form.email.trim(),
      message: finalMessage,
      isAnonymous: form.anonymous,
      hideEmail: form.hideEmail,
      creatorHandle,
      // Backend mengganti PAYID dengan payId asli saat penonton kembali.
      returnUrl: `${window.location.origin}/${creatorHandle}/thank-you?payId=PAYID`,
    }

    setSubmitting(true)
    try {
      if (form.mediaFile) {
        if (!apiEnabled) throw new Error('Unggah media membutuhkan backend API.')
        const { data } = await api.uploadMedia(form.mediaFile)
        payload.mediaUrl = data.url
        payload.mediaType = data.mime
      }
      // Satu sumber riwayat: tagihan dan donasi dibuat bersama di FastAPI.
      // Jalur Node tetap dipakai hanya saat API kreator belum dikonfigurasi.
      const charge = apiEnabled
        ? await api.createDonation({
            handle: creatorHandle,
            amount: form.amount,
            supporter_name: form.name.trim(),
            supporter_email: form.email.trim(),
            message: finalMessage,
            is_anonymous: form.anonymous,
            hide_email: form.hideEmail,
            media_url: payload.mediaUrl || null,
            media_type: payload.mediaType || null,
          }, orderId).then(({ data }) => ({
            payId: data.pay_id,
            donationId: data.donation_id,
            checkoutUrl: data.checkout_url,
            demo: data.pay_id?.startsWith('pym_mock_'),
          }))
        : await createCharge(payload)

      // Ringkasan untuk halaman hasil.
      sessionStorage.setItem(
        'sosiabuzz:lastDonation',
        JSON.stringify({
          orderId,
          payId: charge.payId,
          donationId: charge.donationId,
          amount: form.amount,
          name: displayName,
          message: finalMessage,
          demo: !!charge.demo,
        }),
      )

      if (charge.checkoutUrl) {
        // Halaman bayar mengirim X-Frame-Options: SAMEORIGIN — tidak bisa
        // di-iframe, jadi alihkan tab sepenuhnya.
        window.location.href = charge.checkoutUrl
        return
      }

      navigate(`/${creatorHandle}/thank-you?payId=${encodeURIComponent(charge.payId)}&demo=1`)
    } catch (err) {
      setSubmitting(false)

      // QRIS mati → jangan biarkan penonton buntu. Buat tagihan transfer
      // manual dengan orderId yang sama (backend idempoten).
      if (!apiEnabled && err instanceof PaymentError && err.fallback) {
        try {
          const manual = await createManualCharge(payload)
          setManualCharge(manual)
          setSubmitError(null)
          return
        } catch {
          // Gagal juga → tampilkan error asli di bawah.
        }
      }

      setSubmitError(
        err.message || 'Terjadi kesalahan tak terduga. Coba lagi.',
      )
    }
  }

  const sendProof = async () => {
    if (!manualCharge) return
    setProofing(true)
    try {
      await submitTransferProof(manualCharge.payId)
      sessionStorage.setItem(
        'sosiabuzz:lastDonation',
        JSON.stringify({
          payId: manualCharge.payId,
          amount: manualCharge.payableAmount,
          name: form.anonymous ? 'Anonim' : form.name.trim(),
          message: form.message.trim() || 'Tanpa pesan',
          manual: true,
        }),
      )
    } catch (err) {
      setSubmitError(
        err instanceof PaymentError ? err.message : 'Gagal mengirim konfirmasi. Coba lagi.',
      )
    } finally {
      setProofing(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-lg items-center gap-3 px-4 py-3">
          <Link
            to={`/${creatorHandle}/tribe`}
            className="-ml-1 flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100"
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

      {/* pb-28 = ruang untuk StickySubmitBar di layar kecil. */}
      <form onSubmit={submit} className="mx-auto max-w-lg px-4 py-5 pb-28 sm:pb-5" noValidate>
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

        <DonationForm creator={creator} form={form} set={set} errors={errors} />

        <div className="mt-4">
          {manualCharge ? (
            <ManualTransferCard
              charge={manualCharge}
              amount={form.amount}
              onProof={sendProof}
              submitting={proofing}
            />
          ) : (
            <SummaryCard amount={form.amount} submitting={submitting} submitError={submitError} />
          )}
        </div>
      </form>

      {/* Hanya di layar kecil: tombol bayar selalu dalam jangkauan jempol.
          onSubmit dipanggil langsung karena bar ini di luar <form>.
          Disembunyikan saat kartu transfer manual tampil — di sana tidak ada
          yang perlu di-submit. */}
      <div className={manualCharge ? 'hidden' : 'sm:hidden'}>
        <StickySubmitBar amount={form.amount} submitting={submitting} onSubmit={submit} />
      </div>
    </div>
  )
}
