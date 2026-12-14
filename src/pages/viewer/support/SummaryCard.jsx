import { AlertCircle, Heart, Loader2, Lock } from 'lucide-react'
import { rupiah } from '../../../lib/format'
import { isDemoMode } from '../../../services/payments'

/** Ringkasan nominal + tombol submit + catatan keamanan. */
export default function SummaryCard({ amount, submitting, submitError }) {
  return (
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

      <p className="mt-2.5 hidden items-center justify-center gap-1.5 text-[11px] text-slate-500 sm:flex">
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
