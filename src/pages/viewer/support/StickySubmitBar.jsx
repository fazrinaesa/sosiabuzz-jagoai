import { useEffect, useState } from 'react'
import { Heart, Loader2, Lock } from 'lucide-react'
import { rupiah } from '../../../lib/format'

/**
 * Bar submit yang menempel di bawah layar saat form masih panjang.
 *
 * Kenapa ada: form donasi butuh scroll ~600px di HP. Tanpa ini, penonton
 * harus menggulir jauh untuk menemukan tombol bayar — penyebab utama
 * donasi batal di tengah jalan.
 *
 * Catatan: bar ini dirender DI LUAR <form>, jadi `type="submit"` tidak akan
 * men-submit apa pun. Karena itu ia memanggil onSubmit secara langsung.
 */
export default function StickySubmitBar({ amount, submitting, onSubmit }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 140)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95
        backdrop-blur transition-transform duration-200 print:hidden
        ${visible ? 'translate-y-0' : 'translate-y-full'}`}
      // Ruang aman untuk home indicator iPhone.
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto flex max-w-lg items-center gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
            Total bayar
          </p>
          <p className="truncate text-[17px] font-extrabold leading-tight tracking-tight text-slate-900 tabular-nums">
            {rupiah(amount || 0)}
          </p>
        </div>

        <button
          type="button"
          onClick={onSubmit}
          disabled={submitting}
          className="btn-accent min-h-11 shrink-0 !px-5 !py-3 !text-[13.5px]"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Memproses…
            </>
          ) : (
            <>
              <Heart className="h-4 w-4" /> Lanjut bayar
            </>
          )}
        </button>
      </div>

      <p className="mx-auto flex max-w-lg items-center justify-center gap-1 pb-2 text-[10.5px] text-slate-500">
        <Lock className="h-2.5 w-2.5" /> Diproses aman oleh JagoAI Pay
      </p>
    </div>
  )
}
