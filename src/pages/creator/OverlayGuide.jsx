import { useState } from 'react'
import { Copy, Check, ExternalLink, MonitorPlay, Smartphone, Video, AlertTriangle } from 'lucide-react'

/**
 * Panduan pemasangan overlay (PRD F-14).
 * Tanpa panduan yang jelas, kreator gagal tepat di langkah terakhir — dan
 * produk terasa rusak meski sebenarnya benar.
 */
const GUIDES = [
  {
    id: 'obs',
    name: 'OBS Studio',
    icon: MonitorPlay,
    note: 'Desktop · paling umum dipakai streamer',
    steps: [
      'Buka OBS, lalu pada panel Sources klik tanda + dan pilih Browser.',
      'Beri nama bebas, misalnya “Alert JagoBuzz”, lalu klik OK.',
      'Tempel URL overlay di kolom URL. Lebar 1920, Tinggi 1080.',
      'Centang Shutdown source when not visible agar hemat resource.',
      'Klik OK, lalu tekan Uji alert untuk memastikan alert tampil.',
    ],
  },
  {
    id: 'tiktok',
    name: 'TikTok LIVE Studio',
    icon: Smartphone,
    note: 'Desktop · khusus live TikTok',
    steps: [
      'Buka TikTok LIVE Studio dan login ke akun TikTok kamu.',
      'Klik “Tambahkan sumber”, lalu pilih “Tautan”.',
      'Tempel URL overlay, dan pastikan “Aktifkan suara” menyala.',
      'Atur posisi overlay di kanvas, lalu tekan Uji alert.',
    ],
  },
  {
    id: 'streamlabs',
    name: 'Streamlabs',
    icon: Video,
    note: 'Desktop · alternatif OBS',
    steps: [
      'Buka Streamlabs, pada Sources klik + dan pilih Browser Source.',
      'Tempel URL overlay di kolom URL, lebar 1920 tinggi 1080.',
      'Pastikan overlay Alert berada di urutan layer paling atas.',
      'Tekan Uji alert untuk memverifikasi pemasangan.',
    ],
  },
]

const TROUBLESHOOT = [
  {
    problem: 'Alert tidak muncul sama sekali',
    fix: 'Pastikan browser source aktif (ikon mata tidak dicoret), lalu tekan Uji alert. Jika tetap kosong, hapus dan buat ulang browser source.',
  },
  {
    problem: 'Alert muncul tapi tidak ada suara',
    fix: 'Di pengaturan browser source, jangan centang “Control audio via OBS”. Pastikan juga volume source tidak di-mute.',
  },
  {
    problem: 'Alert kadang muncul kadang tidak',
    fix: 'Cache OBS penuh. Buka browser source, klik “Refresh cache of current page”, lalu centang “Refresh browser when scene becomes active”.',
  },
  {
    problem: 'Alert terhalang layer lain',
    fix: 'Pindahkan browser source overlay ke urutan paling atas pada daftar Sources.',
  },
]

export default function OverlayGuide({ urls }) {
  const [tab, setTab] = useState('obs')
  const [copiedId, setCopiedId] = useState(null)

  const active = GUIDES.find((g) => g.id === tab) ?? GUIDES[0]

  const copy = async (id, value) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 1800)
    } catch {
      /* clipboard bisa diblokir browser */
    }
  }

  return (
    <div className="space-y-5">
      {/* URL per jenis overlay */}
      <div className="card-gradient overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-extrabold text-slate-900">URL overlay</h2>
          <p className="text-[12px] text-slate-500">
            Salin URL sesuai overlay yang ingin dipasang. Setiap overlay punya URL sendiri.
          </p>
        </div>
        <div className="divide-y divide-slate-100">
          {urls.map((u) => (
            <div key={u.id} className="flex items-center gap-3 px-5 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-extrabold text-slate-900">{u.label}</p>
                <code className="block truncate text-[11px] text-slate-500" title={u.url}>
                  {u.url}
                </code>
              </div>
              <button
                onClick={() => copy(u.id, u.url)}
                className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-jago-600"
                aria-label={`Salin URL ${u.label}`}
                title="Salin URL"
              >
                {copiedId === u.id ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
              <a
                href={u.url}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-jago-600"
                aria-label={`Buka ${u.label}`}
                title="Buka overlay"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          ))}
        </div>
      </div>

      {/* Panduan per software */}
      <div className="card-gradient overflow-hidden">
        <div className="flex gap-1 border-b border-slate-100 px-3 py-2">
          {GUIDES.map((g) => {
            const Icon = g.icon
            return (
              <button
                key={g.id}
                onClick={() => setTab(g.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-bold transition
                  ${tab === g.id ? 'bg-jago-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                <Icon className="h-3.5 w-3.5" /> {g.name}
              </button>
            )
          })}
        </div>

        <div className="px-5 py-4">
          <p className="text-[11.5px] font-semibold text-slate-400">{active.note}</p>
          <ol className="mt-3 space-y-2.5">
            {active.steps.map((s, i) => (
              <li key={s} className="flex gap-3">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-jago-100 text-[10.5px] font-extrabold text-jago-700">
                  {i + 1}
                </span>
                <span className="text-[12.5px] leading-relaxed text-slate-700">{s}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Troubleshooting */}
      <div className="card-gradient overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
          <AlertTriangle className="h-4 w-4 text-sawer-500" />
          <h2 className="text-sm font-extrabold text-slate-900">Jika alert tidak muncul</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {TROUBLESHOOT.map((t) => (
            <div key={t.problem} className="px-5 py-3">
              <p className="text-[12.5px] font-extrabold text-slate-800">{t.problem}</p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">{t.fix}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
