import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { BadgeCheck, ChevronLeft, Lock } from 'lucide-react'
import { useStore } from '../../../store/StoreContext'
import { validateDonation, COFFEE_ITEM } from '../../../lib/donationRules'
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
  greeting: '',
  anonymous: false,
  hideEmail: false,
  agreed: false,
  isAdult: false,
  item: null,
  qty: 1,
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

  const [form, setForm] = useState(() => ({
    ...INITIAL,
    ...(presetCoffee
      ? {
          item: { label: COFFEE_ITEM.label, name: COFFEE_ITEM.name, unitPrice: COFFEE_ITEM.unitPrice },
          qty: COFFEE_ITEM.qty,
          amount: COFFEE_ITEM.unitPrice * COFFEE_ITEM.qty,
        }
      : { amount: presetAmount || INITIAL.amount }),
  }))
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [manualCharge, setManualCharge] = useState(null)
  const [proofing, setProofing] = useState(false)

  /** Patch form sekaligus bersihkan error pada field yang disentuh. */
  const set = useCallback((patch) => {
    setForm((f) => ({ ...f, ...patch }))
    setErrors((e) => {
      // Centang Anonim → nama tidak dipakai lagi, error-nya ikut dibuang.
      const touched = patch.anonymous ? [...Object.keys(patch), 'name'] : Object.keys(patch)
      const hit = touched.filter((k) => e[k])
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
    // Pesan kosong dikirim apa adanya — admin yang memutuskan mau menampilkan
    // apa. Jangan kirim "Tanpa pesan" sebagai pesan sungguhan.
    const finalMessage = form.message.trim()
    const orderId = `don_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

    const payload = {
      orderId,
      amount: form.amount,
      name: displayName,
      email: form.email.trim(),
      message: finalMessage,
      greeting: form.greeting.trim(),
      isAnonymous: form.anonymous,
      hideEmail: form.hideEmail,
      creatorHandle,
      ...(form.item ? { item: { ...form.item, qty: form.qty } } : {}),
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
          message: form.message.trim(),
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
    <div className="min-h-screen bg-slate-100/70">
      {/* Band kreator — gelap, jadi satu-satunya jangkar visual di halaman.
          Sheet form naik menimpanya, supaya tidak terasa seperti tumpukan
          kartu putih yang seragam. */}
      <div className="relative overflow-hidden bg-jago-950">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_0%,theme(colors.jago.600/0.75),transparent_58%),radial-gradient(circle_at_92%_18%,theme(colors.sawer.400/0.28),transparent_46%)]" />
        <div className="absolute inset-0 opacity-[0.14] [background-image:radial-gradient(circle,#fff_1px,transparent_1px)] [background-size:20px_20px]" />

        <header className="relative mx-auto flex max-w-lg items-center gap-3 px-4 py-3">
          <Link
            to={`/${creatorHandle}/tribe`}
            className="-ml-1 flex h-11 w-11 items-center justify-center rounded-xl text-white/70 transition hover:bg-white/10 hover:text-white"
            aria-label="Kembali"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <p className="text-[13.5px] font-extrabold text-white">Dukung kreator</p>
          <span className="ml-auto flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-bold text-white/80">
            <Lock className="h-3 w-3" /> Aman
          </span>
        </header>

        <div className="relative mx-auto flex max-w-lg items-center gap-3.5 px-4 pb-16 pt-3">
          <Avatar
            name={creator.displayName}
            emoji={creator.avatarEmoji}
            size="lg"
            className="ring-2 ring-white/20"
          />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 truncate text-[17px] font-extrabold tracking-tight text-white">
              {creator.displayName}
              {creator.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-jago-300" />}
            </p>
            <p className="truncate text-[12px] font-semibold text-white/55">@{creatorHandle}</p>
            {creator.isLive && (
              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-white/70">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-rose-500" />
                </span>
                <span className="truncate">{creator.liveTitle}</span>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* pb-28 = ruang untuk StickySubmitBar di layar kecil. */}
      <form
        onSubmit={submit}
        className="relative mx-auto -mt-10 max-w-lg px-4 pb-28 sm:pb-5"
        noValidate
      >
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
            <SummaryCard
              amount={form.amount}
              item={form.item}
              qty={form.qty}
              submitting={submitting}
              submitError={submitError}
            />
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
