import { useEffect, useRef, useState } from 'react'
import { Upload, X, AlertCircle, Loader2 } from 'lucide-react'
import { api } from '../lib/api'

/**
 * Aturan gambar — sama persis dengan yang ditampilkan di UI dan divalidasi
 * ulang di backend (backend/app/api/uploads.py). Validasi di klien hanya
 * untuk umpan balik cepat; server tetap sumber kebenaran.
 */
const IMAGE_RULES = {
  cover: {
    hint: [
      'Gambar ditampilkan di bagian atas halaman Anda',
      'Hanya format: JPG, JPEG, PNG',
      'Atur zoom dan posisi setelah memilih gambar.',
    ],
  },
  avatar: {
    hint: ['Hanya format: JPG, JPEG, PNG', 'Atur zoom dan posisi setelah memilih gambar.'],
  },
  item: {
    hint: ['Hanya format: JPG, JPEG, PNG', 'Atur zoom dan posisi setelah memilih gambar.'],
  },
  overlay: { hint: ['Hanya format: JPG, JPEG, PNG', 'Atur zoom dan posisi setelah memilih gambar.'] },
}

const ALLOWED = ['image/jpeg', 'image/png']
const OUTPUT_SIZES = { cover: [1400, 400], avatar: [512, 512], item: [800, 800], overlay: [1400, 800] }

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
async function validateImage(file, kind) {
  if (!IMAGE_RULES[kind]) return 'Jenis gambar tidak dikenal'
  if (!ALLOWED.includes(file.type)) return 'Hanya format: JPG, JPEG, PNG'
  try {
    await readDimensions(file)
  } catch (err) {
    return err.message
  }
  return null
}

function renderCrop(image, kind, zoom, x, y, canvas) {
  const [width, height] = OUTPUT_SIZES[kind]
  canvas.width = width
  canvas.height = height
  const fit = Math.max(width / image.naturalWidth, height / image.naturalHeight) * zoom
  const drawnWidth = image.naturalWidth * fit
  const drawnHeight = image.naturalHeight * fit
  canvas.getContext('2d').drawImage(
    image,
    (width - drawnWidth) * x / 100,
    (height - drawnHeight) * y / 100,
    drawnWidth,
    drawnHeight,
  )
}

function croppedFile(image, kind, zoom, x, y) {
  const canvas = document.createElement('canvas')
  renderCrop(image, kind, zoom, x, y, canvas)
  return new Promise((resolve, reject) => canvas.toBlob(
    (blob) => blob
      ? resolve(new File([blob], `${kind}.jpg`, { type: 'image/jpeg' }))
      : reject(new Error('Gagal menyiapkan gambar')),
    'image/jpeg',
    0.88,
  ))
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
  const [pending, setPending] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [position, setPosition] = useState({ x: 50, y: 50 })
  const canvasRef = useRef(null)
  const rule = IMAGE_RULES[kind]

  useEffect(() => {
    if (pending && canvasRef.current) renderCrop(pending.image, kind, zoom, position.x, position.y, canvasRef.current)
  }, [pending, kind, zoom, position])
  useEffect(() => () => { if (pending?.url) URL.revokeObjectURL(pending.url) }, [pending])

  const pick = () => inputRef.current?.click()

  const handleFile = async (file) => {
    if (!file) return
    setError('')
    const problem = await validateImage(file, kind)
    if (problem) {
      setError(problem)
      return
    }

    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      setPending({ image, url })
      setZoom(1)
      setPosition({ x: 50, y: 50 })
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      setError('File gambar tidak dapat dibaca')
    }
    image.src = url
  }

  const saveCrop = async () => {
    setBusy(true)
    setError('')
    try {
      const file = await croppedFile(pending.image, kind, zoom, position.x, position.y)
      if (apiEnabled) {
        const { data } = await api.uploadImage(file, kind)
        await onChange(data.url)
      } else {
        // Mode demo: simpan sebagai data URL (tanpa server).
        const reader = new FileReader()
        const dataUrl = await new Promise((resolve, reject) => {
          reader.onload = () => resolve(reader.result)
          reader.onerror = () => reject(new Error('Gagal membaca gambar'))
          reader.readAsDataURL(file)
        })
        await onChange(dataUrl)
      }
      setPending(null)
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
            className={`w-full object-cover ${kind === 'cover' ? 'aspect-[14/4]' : kind === 'overlay' ? 'aspect-video' : 'aspect-square'}`}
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

      {pending && (
        <div role="dialog" aria-modal="true" aria-label="Atur gambar" className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/70 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-4 shadow-2xl sm:p-6">
            <h3 className="text-base font-bold text-slate-900">Atur gambar</h3>
            <p className="mb-4 text-xs text-slate-500">Sesuaikan zoom dan posisi sebelum menyimpan.</p>
            <canvas ref={canvasRef} aria-label="Pratinjau potongan gambar" className="max-h-[45vh] w-full rounded-xl bg-slate-100 object-contain" />
            {[
              ['Zoom', zoom, (v) => setZoom(v), 1, 3, 0.05],
              ['Geser horizontal', position.x, (v) => setPosition((p) => ({ ...p, x: v })), 0, 100, 1],
              ['Geser vertikal', position.y, (v) => setPosition((p) => ({ ...p, y: v })), 0, 100, 1],
            ].map(([name, current, change, min, max, step]) => (
              <label key={name} className="mt-3 block text-xs font-semibold text-slate-700">{name}
                <input type="range" min={min} max={max} step={step} value={current} onChange={(e) => change(Number(e.target.value))} className="mt-1 w-full accent-jago-600" />
              </label>
            ))}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" disabled={busy} onClick={() => setPending(null)} className="btn-ghost btn-xs">Batal</button>
              <button type="button" disabled={busy} onClick={saveCrop} className="btn-primary btn-xs">{busy ? 'Mengunggah…' : 'Simpan gambar'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
