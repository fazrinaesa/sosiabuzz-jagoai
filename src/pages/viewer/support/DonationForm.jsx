import { useEffect, useState } from 'react'
import { AlertCircle, Check as CheckIcon, ImagePlus, Mail, MessageSquare, Minus, Plus, ShieldCheck, User, Wallet } from 'lucide-react'
import { rupiah } from '../../../lib/format'
import {
  COFFEE_ITEM,
  GREETINGS,
  MAX_MESSAGE,
  MAX_NAME,
  PRESET_MESSAGES,
  QUICK_AMOUNTS,
} from '../../../lib/donationRules'

export function FieldError({ children }) {
  if (!children) return null
  return (
    <p className="mt-2 flex items-start gap-1.5 text-[11.5px] font-semibold text-rose-600">
      <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
      {children}
    </p>
  )
}

/** Satu section di dalam sheet — judul kiri, info tambahan kanan. */
function Section({ title, icon: Icon, aside, invalid, children }) {
  return (
    <section data-invalid={invalid || undefined} className="px-5 py-6">
      <div className="mb-3.5 flex items-baseline justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[14.5px] font-extrabold tracking-tight text-slate-900">
          <Icon className="h-4 w-4 shrink-0 text-jago-500" />
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

/**
 * Checkbox kustom. Input asli tetap ada (sr-only) supaya keyboard, screen
 * reader, dan klik label bekerja seperti biasa.
 */
function Check({ checked, onChange, invalid, children, className = '' }) {
  return (
    <label className={`group flex cursor-pointer items-start gap-3 ${className}`}>
      <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
      <span
        className={`mt-px grid h-5 w-5 shrink-0 place-items-center rounded-[7px] border transition
          ${invalid ? 'border-rose-400' : 'border-slate-400'}
          group-hover:border-jago-500
          peer-checked:border-jago-600 peer-checked:bg-jago-600
          peer-focus-visible:ring-2 peer-focus-visible:ring-jago-300 peer-focus-visible:ring-offset-1`}
      >
        <CheckIcon
          className={`h-3 w-3 text-white transition duration-150 ${
            checked ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
          }`}
          strokeWidth={3.75}
        />
      </span>
      <span className="min-w-0 flex-1 text-[12.5px] leading-[1.55] text-slate-600">{children}</span>
    </label>
  )
}

/** Sakelar Anonim — menempel di baris label nama, bukan baris sendiri. */
function AnonimSwitch({ checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center gap-2">
      <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
      <span
        className={`text-[11.5px] font-bold transition ${
          checked ? 'text-jago-700' : 'text-slate-400'
        }`}
      >
        Anonim
      </span>
      <span
        className={`relative h-5 w-9 rounded-full transition-colors ${
          checked ? 'bg-jago-600' : 'bg-slate-200'
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-all duration-200 ${
            checked ? 'left-[18px]' : 'left-0.5'
          }`}
        />
      </span>
    </label>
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
  const nearLimit = form.message.length > MAX_MESSAGE - 25
  const item = form.item
  const qty = form.qty
  const total = item ? item.unitPrice * qty : form.amount

  const setQty = (next) => {
    const n = Math.min(Math.max(next, 1), COFFEE_ITEM.maxQty)
    set({ qty: n, amount: item.unitPrice * n })
  }

  return (
    <div className="card divide-y divide-slate-100 overflow-hidden">
      {/* ---- NOMINAL / ITEM ---- */}
      {item ? (
        <Section
          title={item.label}
          icon={Wallet}
          invalid={!!errors.amount}
          aside={
            <button
              type="button"
              onClick={() => set({ item: null, qty: 1, amount: 10_000 })}
              className="text-[11px] font-bold text-jago-600 transition hover:text-jago-700"
            >
              Ganti nominal bebas
            </button>
          }
        >
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sawer-100 text-[22px]">
              ☕
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-extrabold text-slate-900">{item.name}</p>
              <p className="text-[11.5px] font-semibold text-slate-500">
                {rupiah(item.unitPrice)} / unit
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setQty(qty - 1)}
                disabled={qty <= 1}
                aria-label="Kurangi jumlah"
                className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span
                className="w-9 text-center text-[15px] font-extrabold tabular-nums text-slate-900"
                aria-label="Jumlah"
              >
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty(qty + 1)}
                disabled={qty >= COFFEE_ITEM.maxQty}
                aria-label="Tambah jumlah"
                className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-3 flex items-baseline justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
            <span className="text-[12px] font-bold text-slate-600">
              {qty} × {rupiah(item.unitPrice)}
            </span>
            <span className="text-[19px] font-extrabold tracking-tight text-slate-900 tabular-nums">
              {rupiah(total)}
            </span>
          </div>
          <FieldError>{errors.amount}</FieldError>
        </Section>
      ) : (
        <Section title="Nominal dukungan" icon={Wallet} invalid={!!errors.amount}>
          <div className="relative rounded-2xl border border-slate-200 bg-white px-4 py-3 transition focus-within:border-jago-400 focus-within:ring-4 focus-within:ring-jago-100">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[20px] font-extrabold leading-none text-slate-400">Rp</span>
              <input
                inputMode="numeric"
                value={form.amount ? Number(form.amount).toLocaleString('id-ID') : ''}
                onChange={(e) => set({ amount: Number(e.target.value.replace(/\D/g, '')) || 0 })}
                placeholder="0"
                aria-label="Nominal donasi"
                className="w-full bg-transparent p-0 text-[32px] font-extrabold leading-none tracking-tight text-slate-900 tabular-nums outline-none placeholder:text-slate-300"
              />
            </div>
          </div>
          <FieldError>{errors.amount}</FieldError>

          <div className="mt-3 grid grid-cols-5 gap-1.5">
            {QUICK_AMOUNTS.map((amt) => {
              const active = form.amount === amt
              return (
                <button
                  key={amt}
                  type="button"
                  onClick={() => set({ amount: amt })}
                  aria-pressed={active}
                  className={`rounded-xl border py-2.5 text-[11.5px] font-bold tabular-nums transition
                    ${
                      active
                        ? 'border-jago-600 bg-jago-600 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-jago-300 hover:bg-jago-50'
                    }`}
                >
                  {rupiah(amt, { compact: true }).replace('Rp', '')}
                </button>
              )
            })}
          </div>
        </Section>
      )}

      {/* ---- SAPAAN ---- */}
      <Section title="Sapaan singkat" icon={MessageSquare} invalid={!!errors.greeting}>
        <div className="flex flex-wrap gap-1.5">
          {GREETINGS.map((g) => {
            const active = form.greeting === g
            return (
              <button
                key={g}
                type="button"
                onClick={() => set({ greeting: active ? '' : g })}
                aria-pressed={active}
                className={`inline-flex min-h-9 items-center rounded-full px-3 text-[11.5px] font-semibold transition
                  ${
                    active
                      ? 'bg-jago-600 text-white'
                      : 'bg-jago-50 text-jago-700 hover:bg-jago-100'
                  }`}
              >
                {g}
              </button>
            )
          })}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
          Muncul di alert layar live kreator. Boleh dikosongkan.
        </p>
        <FieldError>{errors.greeting}</FieldError>
      </Section>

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
      <Section
        title="Pesan untuk kreator"
        icon={MessageSquare}
        invalid={!!errors.message}
        aside={
          <span
            className={`text-[11px] font-bold tabular-nums ${
              nearLimit ? 'text-amber-600' : 'text-slate-400'
            }`}
          >
            {form.message.length}/{MAX_MESSAGE}
          </span>
        }
      >
        <textarea
          value={form.message}
          onChange={(e) => set({ message: e.target.value.slice(0, MAX_MESSAGE) })}
          placeholder="Tulis sesuatu yang bikin kreator semangat…"
          aria-label="Pesan untuk kreator"
          className="input min-h-[92px] resize-none leading-relaxed"
        />
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {PRESET_MESSAGES.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => set({ message: p })}
              className="inline-flex min-h-9 items-center whitespace-nowrap rounded-full bg-jago-50 px-3 text-[11px] font-semibold text-jago-700 transition hover:bg-jago-100"
            >
              {p}
            </button>
          ))}
        </div>
        <FieldError>{errors.message}</FieldError>
      </Section>

      {/* ---- IDENTITAS ---- */}
      <Section title="Data kamu" icon={User} invalid={!!errors.name || !!errors.email}>
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <label className="text-[12px] font-bold text-slate-600">Nama Anda</label>
          <AnonimSwitch
            checked={form.anonymous}
            onChange={(e) => set({ anonymous: e.target.checked })}
          />
        </div>
        <input
          value={form.anonymous ? 'Anonim' : form.name}
          onChange={(e) => set({ name: e.target.value.slice(0, MAX_NAME) })}
          disabled={form.anonymous}
          placeholder="Nama atau username"
          data-invalid={!!errors.name || undefined}
          className={`input ${form.anonymous ? '!border-dashed !bg-slate-50 !text-slate-400' : ''}`}
        />
        <FieldError>{errors.name}</FieldError>

        <label className="mt-4 mb-1.5 flex items-center gap-1.5 text-[12px] font-bold text-slate-600">
          <Mail className="h-3.5 w-3.5 text-jago-500" /> Email Anda
        </label>
        <input
          type="email"
          value={form.email}
          onChange={(e) => set({ email: e.target.value })}
          placeholder="nama@email.com"
          autoComplete="email"
          data-invalid={!!errors.email || undefined}
          className="input"
        />
        <FieldError>{errors.email}</FieldError>
        <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
          Dipakai untuk bukti pembayaran dan menghubungimu jika ada kendala.
        </p>

        <Check
          className="mt-4"
          checked={form.hideEmail}
          onChange={(e) => set({ hideEmail: e.target.checked })}
        >
          Sembunyikan email saya dari {creator.displayName}
        </Check>
      </Section>

      {/* ---- PERNYATAAN ---- */}
      <Section title="Konfirmasi" icon={ShieldCheck} invalid={!!errors.agreed || !!errors.isAdult}>
        <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 px-3.5 py-3">
          <ShieldCheck className="mt-px h-4 w-4 shrink-0 text-emerald-600" />
          <p className="text-[11.5px] leading-relaxed text-slate-600">
            Donasi diproses lewat QRIS. Dana tidak dapat dikembalikan setelah pembayaran
            berhasil.
          </p>
        </div>

        <Check
          className="mt-4"
          checked={form.agreed}
          onChange={(e) => set({ agreed: e.target.checked })}
          invalid={!!errors.agreed}
        >
          Dengan ini saya menyatakan transaksi ini murni dukungan saya untuk{' '}
          <b className="text-slate-800">{creator.displayName}</b>, tidak dapat dikembalikan,
          bukan untuk transaksi komersial, bukan untuk aktivitas ilegal apa pun.
        </Check>
        <FieldError>{errors.agreed}</FieldError>

        <Check
          className="mt-3.5"
          checked={form.isAdult}
          onChange={(e) => set({ isAdult: e.target.checked })}
          invalid={!!errors.isAdult}
        >
          Saya berusia 18 tahun atau lebih
        </Check>
        <FieldError>{errors.isAdult}</FieldError>
      </Section>
    </div>
  )
}
