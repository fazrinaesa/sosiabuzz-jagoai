import { useState } from 'react'
import { AlertTriangle, Check, Copy, Landmark, Loader2 } from 'lucide-react'
import { rupiah } from '../../../lib/format'

/** Kartu instruksi transfer manual — muncul saat QRIS tidak tersedia. */
export default function ManualTransferCard({ charge, amount, onProof, submitting }) {
  const [copied, setCopied] = useState(null)
  const [sent, setSent] = useState(false)

  const bank = charge.bank
  const payable = charge.payableAmount ?? amount

  const copy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      setTimeout(() => setCopied(null), 1600)
    } catch {
      // Clipboard bisa diblokir browser; nomor tetap terbaca di layar.
    }
  }

  const rows = [
    { key: 'bank', label: 'Bank', value: bank?.name ?? 'BRI', copyable: false },
    { key: 'number', label: 'Nomor rekening', value: bank?.number ?? '-', copyable: true },
    { key: 'holder', label: 'Atas nama', value: bank?.holder ?? 'JagoAI', copyable: false },
    { key: 'amount', label: 'Nominal transfer', value: rupiah(payable), copyable: true, exact: true },
  ]

  const handleProof = async () => {
    await onProof()
    setSent(true)
  }

  return (
    <div className="card overflow-hidden">
      <div className="flex items-start gap-2.5 bg-amber-50 px-5 py-3.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div className="min-w-0">
          <p className="text-[12px] font-extrabold text-amber-900">QRIS sedang tidak tersedia</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-amber-800">
            Kamu tetap bisa mendukung lewat transfer bank. Moderator akan memverifikasi
            manual.
          </p>
        </div>
      </div>

      <div className="p-5">
        <div className="mb-3 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
          <Landmark className="h-3.5 w-3.5" /> Transfer bank
        </div>

        <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200">
          {rows.map((r) => (
            <div key={r.key} className="flex items-center gap-3 px-3.5 py-2.5">
              <dt className="w-[104px] shrink-0 text-[11px] font-semibold text-slate-500">
                {r.label}
              </dt>
              <dd
                className={`min-w-0 flex-1 truncate text-[12.5px] font-extrabold ${
                  r.exact ? 'text-jago-700' : 'text-slate-900'
                }`}
              >
                {r.value}
              </dd>
              {r.copyable && (
                <button
                  type="button"
                  onClick={() => copy(r.value.replace(/\D/g, '') || r.value, r.key)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                  aria-label={`Salin ${r.label}`}
                >
                  {copied === r.key ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              )}
            </div>
          ))}
        </dl>

        <div className="mt-3 rounded-xl bg-jago-50 px-3.5 py-3">
          <p className="text-[11px] leading-relaxed text-jago-800">
            <b>Penting:</b> transfer <b>tepat {rupiah(payable)}</b> — bukan{' '}
            {rupiah(amount)}. Tiga angka terakhir (
            <b>{charge.manualCode}</b>) adalah kode unikmu, dipakai moderator untuk
            mencocokkan pembayaran.
          </p>
        </div>

        {sent ? (
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 px-3.5 py-3">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <p className="text-[11.5px] leading-relaxed text-emerald-800">
              Terima kasih. Donasimu <b>menunggu verifikasi moderator</b>. Alert akan
              muncul di layar live setelah diverifikasi.
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleProof}
            disabled={submitting}
            className="btn-primary mt-4 w-full !py-3.5 !text-[14px]"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Memproses…
              </>
            ) : (
              'Saya sudah transfer'
            )}
          </button>
        )}
      </div>
    </div>
  )
}
