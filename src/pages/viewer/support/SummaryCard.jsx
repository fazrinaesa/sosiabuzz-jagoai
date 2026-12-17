import { AlertCircle, Heart, Loader2, Lock } from 'lucide-react'
import { rupiah } from '../../../lib/format'
import { isDemoMode } from '../../../services/payments'

/** Ringkasan nominal + tombol submit + catatan keamanan. */
export default function SummaryCard({ amount, item, qty, submitting, submitError }) {
  return (
    <div className="card p-5">
      <dl className="space-y-2 text-[12.5px]">
        {item ? (
          <div className="flex items-center justify-between">
            <dt className="text-slate-500">
              {item.name} × {qty}
            </dt>
            <dd className="font-bold tabular-nums text-slate-900">
              {rupiah(item.unitPrice * qty)}
            </dd>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <dt className="text-slate-500">Nominal dukungan</dt>
            <dd className="font-bold tabular-nums text-slate-900">{rupiah(amount || 0)}</dd>
          </div>
        )}
        <div className="flex items-center justify-between">
          <dt className="text-slate-500">Biaya tambahan</dt>
          <dd className="font-bold text-emerald-600">Gratis</dd>
        </div>
      </dl>

      <div className="my-4 border-t border-dashed border-slate-200" />

      <div className="flex items-baseline justify-between">
        <span className="text-[12.5px] font-bold text-slate-600">Total bayar</span>
        <span className="text-[24px] font-extrabold leading-none tracking-tight text-slate-900 tabular-nums">
          {rupiah(amount || 0)}
        </span>
      </div>

      {submitError && (
        <div className="mt-3.5 flex items-start gap-2 rounded-xl bg-rose-50 px-3 py-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p className="text-[11.5px] leading-relaxed text-rose-700">{submitError}</p>
        </div>
      )}

      {/* Di layar kecil tombol ini digantikan StickySubmitBar supaya tidak dobel. */}
      <button
        type="submit"
        disabled={submitting}
        className="btn-accent mt-4 hidden w-full !py-3.5 !text-[14.5px] sm:inline-flex"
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

      <p className="mt-3 hidden items-center justify-center gap-1.5 text-[11px] text-slate-500 sm:flex">
        <Lock className="h-3 w-3" /> Pembayaran diproses aman oleh JagoAI Pay
      </p>

      {isDemoMode && (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2.5 text-[10.5px] leading-relaxed text-amber-900">
          <b>Mode demo:</b> backend belum tersambung, jadi halaman pembayaran asli belum muncul.
          Isi <code className="rounded bg-white px-1">VITE_API_BASE_URL</code> untuk mengaktifkan
          QRIS asli.
        </p>
      )}
    </div>
  )
}
