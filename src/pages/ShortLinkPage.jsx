import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, Compass } from 'lucide-react'
import { useStore } from '../store/StoreContext'

/** Judul tab + meta OG mengikuti konteks halaman. */
function useMeta(title, description) {
  useEffect(() => {
    const prevTitle = document.title
    document.title = title

    const tags = [
      ['meta', 'property', 'og:title', title],
      ['meta', 'property', 'og:description', description],
      ['meta', 'name', 'description', description],
    ]
    const added = tags.map(([tag, attr, key, value]) => {
      const el = document.createElement(tag)
      el.setAttribute(attr, key)
      el.setAttribute('content', value)
      document.head.appendChild(el)
      return el
    })

    return () => {
      document.title = prevTitle
      added.forEach((el) => el.remove())
    }
  }, [title, description])
}

/**
 * Pintu masuk pendek untuk bio/chat live.
 * /jagoai  → halaman donasi kreator aktif
 * URL sependek ini jauh lebih layak ditempel di bio TikTok daripada
 * /diormajorie/tribe.
 */
export default function ShortLinkPage() {
  const { creator } = useStore()
  useMeta(
    `Dukung ${creator.displayName} — SosiaBuzz JagoAI`,
    `Kirim dukungan untuk ${creator.displayName} lewat QRIS. Cepat, aman, langsung tampil di layar live.`,
  )

  return (
    <div className="grid min-h-screen place-items-center bg-slate-50 px-4">
      <div className="w-full max-w-sm text-center">
        <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-jago-400 to-jago-700 text-3xl shadow-lg shadow-jago-200">
          🤖
        </div>

        <h1 className="text-[22px] font-extrabold tracking-tight text-slate-900">
          Dukung {creator.displayName}
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-slate-500">
          Kirim dukungan lewat QRIS. Alert-nya langsung muncul di layar live.
        </p>

        <div className="mt-6 space-y-2.5">
          <Link
            to={`/${creator.handle}/support`}
            className="btn-primary w-full !py-3.5 !text-[14px]"
          >
            Kirim dukungan <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to={`/${creator.handle}/tribe`}
            className="btn-ghost w-full !py-3 !text-[13px]"
          >
            <Compass className="h-4 w-4" /> Lihat profil kreator
          </Link>
        </div>

        <p className="mt-6 text-[11px] text-slate-400">
          Pembayaran diproses aman oleh JagoAI Pay
        </p>
      </div>
    </div>
  )
}

/** Halaman 404 — sebelumnya URL salah dilempar ke /start tanpa penjelasan. */
export function NotFoundPage() {
  const { handle } = useParams()
  useMeta('Halaman tidak ditemukan — SosiaBuzz JagoAI', 'Halaman yang kamu cari tidak ada.')

  return (
    <div className="grid min-h-screen place-items-center bg-slate-50 px-4">
      <div className="w-full max-w-sm text-center">
        <p className="text-[56px] font-extrabold leading-none tracking-tighter text-slate-200">
          404
        </p>
        <h1 className="mt-3 text-[19px] font-extrabold text-slate-900">
          Halaman tidak ditemukan
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-slate-500">
          Alamat <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11.5px]">
            {handle ? `/${handle}` : window.location.pathname}
          </code>{' '}
          tidak ada. Mungkin tautannya salah ketik atau sudah dihapus.
        </p>

        <div className="mt-6 space-y-2.5">
          <Link to="/start" className="btn-primary w-full !py-3.5 !text-[14px]">
            Kembali ke halaman utama
          </Link>
          <Link to="/" className="btn-ghost w-full !py-3 !text-[13px]">
            Buka beranda
          </Link>
        </div>
      </div>
    </div>
  )
}
