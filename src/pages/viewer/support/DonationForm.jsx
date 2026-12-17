import { useEffect, useState } from 'react'
import { AlertCircle, Mail, MessageSquare, ShieldCheck, User, Wallet, ImagePlus } from 'lucide-react'
import { rupiah } from '../../../lib/format'
import { MAX_MESSAGE, MAX_NAME, PRESET_MESSAGES, QUICK_AMOUNTS } from '../../../lib/donationRules'

export function FieldError({ children }) {
  if (!children) return null
  return (
    <p className="mt-1.5 flex items-start gap-1.5 text-[11.5px] font-semibold text-rose-600">
      <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
      {children}
    </p>
  )
}

function MediaPreview({ file }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!file) return
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file])
  if (!file || !url) return null
  return file.type.startsWith('video/')
    ? <video src={url} controls className="mt-3 max-h-48 w-full rounded-xl object-contain" />
    : <img src={url} alt="Pratinjau media alert" className="mt-3 max-h-48 w-full rounded-xl object-contain" />
}

/**
 * Seluruh field form donasi. Stateless — semua nilai & error datang dari induk.
 *
 * @param {object}   p.form    nilai form
 * @param {Function} p.set     (patch) => void
 * @param {object}   p.errors  peta error per field
 */
export default function DonationForm({ creator, form, set, errors }) {
  return (
    <div className="space-y-4">
      {/* ---- NOMINAL ---- */}
      <section className="card p-5" data-invalid={!!errors.amount}>
        <label className="label flex items-center gap-1.5">
          <Wallet className="h-3.5 w-3.5 text-jago-500" /> Nominal
        </label>

        <div className="mb-3 grid grid-cols-3 gap-2">
          {QUICK_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => set({ amount: amt })}
              className={`rounded-xl border px-2 py-3 text-[12.5px] font-extrabold transition
                ${
                  form.amount === amt
                    ? 'border-jago-500 bg-jago-50 text-jago-700 ring-2 ring-jago-100'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-jago-300 hover:bg-jago-50/60'
                }`}
            >
              {rupiah(amt, { compact: true })}
            </button>
          ))}
        </div>

        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
            Rp
          </span>
          <input
            inputMode="numeric"
            value={form.amount ? Number(form.amount).toLocaleString('id-ID') : ''}
            onChange={(e) => set({ amount: Number(e.target.value.replace(/\D/g, '')) || 0 })}
            placeholder="0"
            aria-label="Nominal donasi"
            className="input !pl-9 !text-[15px] !font-bold"
          />
        </div>
        <FieldError>{errors.amount}</FieldError>
      </section>

      <section className="card p-5">
        <label className="label flex items-center gap-1.5" htmlFor="donor-media"><ImagePlus className="h-4 w-4 text-jago-500" /> Media untuk alert live</label>
        <p className="mb-2 text-[11.5px] text-slate-500">Opsional. Foto, GIF, atau video akan tampil bersama alert setelah pembayaran berhasil.</p>
        <input id="donor-media" type="file" accept="image/jpeg,image/png,image/gif,video/mp4,video/webm"
          className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-jago-50 file:px-3 file:py-2 file:font-bold file:text-jago-700"
          onChange={(event) => set({ mediaFile: event.target.files?.[0] || null })} />
        {form.mediaFile && <p className="mt-2 truncate text-xs text-slate-500">{form.mediaFile.name}</p>}
        <MediaPreview file={form.mediaFile} />
        <FieldError>{errors.mediaFile}</FieldError>
      </section>

      {/* ---- PESAN ---- */}
      <section className="card p-5" data-invalid={!!errors.message}>
        <div className="mb-1.5 flex items-end justify-between">
          <label className="label !mb-0 flex items-center gap-1.5">
            <MessageSquare className="h-3.5 w-3.5 text-jago-500" /> Pesan
          </label>
          <span className="text-[10.5px] font-semibold text-slate-500">
            {form.message.length} / {MAX_MESSAGE}
          </span>
        </div>
        <textarea
          value={form.message}
          onChange={(e) => set({ message: e.target.value.slice(0, MAX_MESSAGE) })}
          placeholder="Tulis sesuatu yang bikin kreator semangat…"
          aria-label="Pesan untuk kreator"
          className="input min-h-[84px] resize-y"
        />
        {/* Chip ringkas: satu baris teks (emoji tidak jatuh sendiri),
            tinggi tetap 44px agar nyaman disentuh. */}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {PRESET_MESSAGES.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => set({ message: p })}
              className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full border border-slate-200 px-2.5 text-[10px] font-semibold text-slate-600 transition hover:border-jago-300 hover:bg-jago-50 hover:text-jago-700"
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
          value={form.anonymous ? 'Anonim' : form.name}
          onChange={(e) => set({ name: e.target.value.slice(0, MAX_NAME) })}
          disabled={form.anonymous}
          placeholder="Nama atau username"
          data-invalid={!!errors.name}
          className={`input ${form.anonymous ? '!bg-slate-50 !text-slate-400' : ''}`}
        />
        <FieldError>{errors.name}</FieldError>

        <label className="mt-2.5 flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5">
          <input
            type="checkbox"
            checked={form.anonymous}
            onChange={(e) => set({ anonymous: e.target.checked })}
            className="h-5 w-5 rounded border-slate-300 accent-jago-600"
          />
          <span className="text-[12.5px] font-semibold text-slate-600">Anonim</span>
        </label>

        {/* EMAIL — wajib, sama seperti SociaBuzz */}
        <label className="label mt-4 flex items-center gap-1.5">
          <Mail className="h-3.5 w-3.5 text-jago-500" /> Email Anda
        </label>
        <input
          type="email"
          value={form.email}
          onChange={(e) => set({ email: e.target.value })}
          placeholder="nama@email.com"
          autoComplete="email"
          data-invalid={!!errors.email}
          className="input"
        />
        <FieldError>{errors.email}</FieldError>
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
          Dipakai untuk bukti pembayaran dan menghubungimu jika ada kendala.
        </p>

        <label className="mt-2.5 flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-1 transition hover:bg-slate-50">
          <input
            type="checkbox"
            checked={form.hideEmail}
            onChange={(e) => set({ hideEmail: e.target.checked })}
            className="h-5 w-5 shrink-0 rounded border-slate-300 accent-jago-600"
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

        <label
          className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-xl px-1 py-1 transition hover:bg-slate-50"
          data-invalid={!!errors.agreed}
        >
          <input
            type="checkbox"
            checked={form.agreed}
            onChange={(e) => set({ agreed: e.target.checked })}
            className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-300 accent-jago-600"
          />
          <span className="text-[11.5px] leading-relaxed text-slate-600">
            Dengan ini saya menyatakan transaksi ini murni dukungan saya untuk{' '}
            <b>{creator.displayName}</b>, tidak dapat dikembalikan, bukan untuk transaksi
            komersial, bukan untuk aktivitas ilegal apa pun.
          </span>
        </label>
        <FieldError>{errors.agreed}</FieldError>

        <label
          className="mt-2.5 flex min-h-11 cursor-pointer items-start gap-2.5 rounded-xl px-1 py-1 transition hover:bg-slate-50"
          data-invalid={!!errors.isAdult}
        >
          <input
            type="checkbox"
            checked={form.isAdult}
            onChange={(e) => set({ isAdult: e.target.checked })}
            className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-300 accent-jago-600"
          />
          <span className="text-[11.5px] leading-relaxed text-slate-600">
            Saya berusia 18 tahun atau lebih
          </span>
        </label>
        <FieldError>{errors.isAdult}</FieldError>
      </section>
    </div>
  )
}
