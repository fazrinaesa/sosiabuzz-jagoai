import { useRef, useState } from 'react'
import { Upload, X, AlertCircle, Loader2 } from 'lucide-react'
import { api } from '../lib/api'

/**
 * Aturan gambar — sama persis dengan yang ditampilkan di UI dan divalidasi
 * ulang di backend (backend/app/api/uploads.py). Validasi di klien hanya
 * untuk umpan balik cepat; server tetap sumber kebenaran.
 */
export const IMAGE_RULES = {
  cover: {
    minW: 1000,
    minH: 285,
    ratio: 14 / 4,
    ratioTolerance: 0.25,
    hint: [
      'Gambar ditampilkan di bagian atas halaman Anda',
      'Hanya format: JPG, JPEG, PNG',
      'Ukuran file maksimum: 1MB',
      'Lebar gambar minimum: 1000px',
      'Tinggi gambar minimum: 285px',
      'Rasio gambar yang disarankan: 14 : 4 (lebar : tinggi)',
    ],
  },
  avatar: {
    minW: 320,
    minH: 320,
    ratio: null,
    ratioTolerance: null,
    hint: ['Hanya format: JPG, JPEG, PNG', 'Tinggi & lebar gambar minimum: 320px'],
  },
  item: {
    minW: 100,
    minH: 100,
    ratio: null,
    ratioTolerance: null,
    hint: ['Hanya format: JPG, JPEG, PNG', 'Tinggi & lebar gambar minimum: 100px'],
  },
}

const MAX_BYTES = 1024 * 1024
const ALLOWED = ['image/jpeg', 'image/png']

/** Baca dimensi gambar di browser tanpa mengunggah. */
function readDimensions(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve({ w: img.naturalWidth, h: img.naturalHeight })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('File bukan gambar yang valid'))
    }
    img.src = url
  })
}

/** Validasi klien. Mengembalikan pesan error atau null. */
export async function validateImage(file, kind) {
  const rule = IMAGE_RULES[kind]
  if (!ALLOWED.includes(file.type)) return 'Hanya format: JPG, JPEG, PNG'
  if (file.size > MAX_BYTES) return 'Ukuran file maksimum 1MB'

  let dim
  try {
    dim = await readDimensions(file)
  } catch (err) {
    return err.message
  }
  if (dim.w < rule.minW || dim.h < rule.minH) {
    return `Ukuran gambar minimum: ${rule.minW}x${rule.minH}px (gambar ini ${dim.w}x${dim.h}px)`
  }
  if (rule.ratio) {
    const actual = dim.w / dim.h
    if (Math.abs(actual - rule.ratio) > rule.ratio * rule.ratioTolerance) {
      return `Rasio gambar yang disarankan 14 : 4 (lebar : tinggi). Gambar ini ${dim.w}x${dim.h}px.`
    }
  }
  return null
}

/**
 * Input unggah gambar dengan pratinjau + daftar ketentuan.
 *
 * Mode API → unggah ke backend, simpan URL. Mode demo → data URL agar
 * pratinjau tetap jalan tanpa server.
 */
export default function ImageUpload({
  kind = 'cover',
  value = '',
  onChange,
  apiEnabled = false,
  label = 'Pilih gambar',
  className = '',
}) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const rule = IMAGE_RULES[kind]

  const pick = () => inputRef.current?.click()

  const handleFile = async (file) => {
    if (!file) return
    setError('')
    const problem = await validateImage(file, kind)
    if (problem) {
      setError(problem)
      return
    }

    setBusy(true)
    try {
      if (apiEnabled) {
        const { data } = await api.uploadImage(file, kind)
        onChange(data.url)
      } else {
        // Mode demo: simpan sebagai data URL (tanpa server).
        const reader = new FileReader()
        reader.onload = () => onChange(reader.result)
        reader.readAsDataURL(file)
      }
    } catch (err) {
      setError(err.message || 'Gagal mengunggah gambar')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={className}>
      {value ? (
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
          <img
            src={value}
            alt="Pratinjau"
            className={`w-full object-cover ${kind === 'avatar' ? 'aspect-square' : 'aspect-video'}`}
          />
          <div className="absolute right-2 top-2 flex gap-1.5">
            <button
              type="button"
              onClick={pick}
              disabled={busy}
              className="rounded-lg bg-white/95 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 shadow-sm backdrop-blur transition hover:bg-white"
            >
              Ganti
            </button>
            <button
              type="button"
              onClick={() => onChange('')}
              className="grid h-7 w-7 place-items-center rounded-lg bg-white/95 text-slate-500 shadow-sm backdrop-blur transition hover:bg-rose-50 hover:text-rose-600"
              aria-label="Hapus gambar"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={pick}
          disabled={busy}
          className="flex w-full flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60 px-4 py-6 text-center transition hover:border-jago-300 hover:bg-jago-50/40"
        >
          {busy ? (
            <Loader2 className="h-5 w-5 animate-spin text-jago-600" />
          ) : (
            <Upload className="h-5 w-5 text-slate-400" />
          )}
          <span className="text-[12px] font-bold text-slate-700">
            {busy ? 'Mengunggah…' : label}
          </span>
          <span className="text-[10.5px] text-slate-400">Klik untuk memilih file</span>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0])
          e.target.value = ''
        }}
      />

      {error && (
        <p className="mt-2 flex items-start gap-1.5 text-[11px] font-semibold text-rose-600">
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" /> {error}
        </p>
      )}

      <ul className="mt-2 space-y-0.5">
        {rule.hint.map((h) => (
          <li key={h} className="flex items-start gap-1.5 text-[10.5px] leading-relaxed text-slate-400">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-300" />
            {h}
          </li>
        ))}
      </ul>
    </div>
  )
}
