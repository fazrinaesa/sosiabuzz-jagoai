import { Link } from 'react-router-dom'
import {
  Heart,
  LayoutDashboard,
  MonitorPlay,
  ArrowRight,
  Users,
  ShieldCheck,
  Radio,
  Sparkles,
} from 'lucide-react'
import { useStore } from '../store/StoreContext'
import { rupiah } from '../lib/format'

const ROLES = [
  {
    to: (h) => `/${h}/tribe`,
    icon: Heart,
    tone: 'bg-sawer-50 text-sawer-600 ring-sawer-200',
    badge: 'Sisi penonton',
    title: 'Halaman Donasi',
    desc: 'Yang dibuka penonton. Isi nama, nominal, dan pesan, lalu bayar lewat QRIS.',
    points: ['Profil kreator', 'Form nominal + pesan', 'QRIS checkout'],
    cta: 'Buka sebagai penonton',
    accent: 'btn-accent',
  },
  {
    // Saat sudah login, langsung ke console; kalau belum, ke halaman auth.
    to: () => '/masuk',
    icon: LayoutDashboard,
    tone: 'bg-jago-50 text-jago-600 ring-jago-200',
    badge: 'Sisi kreator',
    title: 'Dashboard Kreator',
    desc: 'Console untuk JagoAI dan moderator. Cek pembayaran masuk, klik Verifikasi.',
    points: ['Statistik & grafik', 'Verifikasi donasi', 'Pengaturan overlay'],
    cta: 'Buka sebagai kreator',
    accent: 'btn-primary',
  },
  {
    to: (h) => `/overlay/${h}`,
    icon: MonitorPlay,
    tone: 'bg-slate-100 text-slate-600 ring-slate-200',
    badge: 'Layar live',
    title: 'Overlay OBS',
    desc: 'Halaman transparan untuk Browser Source. Alert donasi muncul di sini.',
    points: ['Latar transparan', 'Antrean alert', 'Siap 1920×1080'],
    cta: 'Buka overlay',
    accent: 'btn-ghost',
  },
]

export default function StartPage() {
  const { creator, donations, stats } = useStore()
  const pending = donations.filter((d) => d.status === 'review').length

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-3.5">
          <Link to="/" className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-gradient-to-br from-jago-400 to-jago-700 text-[15px] shadow-sm">
              🤖
            </span>
            <span className="text-[15px] font-extrabold tracking-tight text-slate-900">
              SosiaBuzz
              <span className="ml-1 rounded bg-jago-100 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-jago-700">
                JagoAI
              </span>
            </span>
          </Link>
          <span className="ml-auto chip bg-emerald-50 text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Prototipe
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10 sm:py-14">
        <div className="text-center">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-jago-200 bg-white px-3.5 py-1.5 text-[12px] font-bold text-jago-700 shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-sawer-500" />
            Semua halaman ada di satu aplikasi
          </div>
          <h1 className="mx-auto mt-4 max-w-2xl text-[28px] font-extrabold leading-tight tracking-tight text-slate-900 sm:text-[38px]">
            Mau masuk sebagai siapa?
          </h1>
          <p className="mx-auto mt-2.5 max-w-lg text-[14px] leading-relaxed text-slate-600">
            Ini satu aplikasi dengan tiga peran. Pilih salah satu untuk mulai — setelah masuk, kamu
            bisa pindah peran lewat tombol di pojok kanan bawah.
          </p>
        </div>

        {/* Role cards */}
        <div className="mt-9 grid gap-4 md:grid-cols-3">
          {ROLES.map(({ to, icon: Icon, tone, badge, title, desc, points, cta, accent }) => (
            <Link
              key={title}
              to={to(creator.handle)}
              className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lift"
            >
              <div className={`grid h-11 w-11 place-items-center rounded-xl ring-1 ${tone}`}>
                <Icon className="h-5 w-5" />
              </div>
              <p className="mt-3.5 flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
                {badge}
                {badge === 'Sisi kreator' && (
                  <span className="rounded bg-jago-100 px-1.5 py-0.5 text-[9px] text-jago-700">
                    mulai di sini
                  </span>
                )}
              </p>
              <h2 className="mt-1 text-[16px] font-extrabold text-slate-900">{title}</h2>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-500">{desc}</p>

              <ul className="mt-3.5 space-y-1.5">
                {points.map((p) => (
                  <li key={p} className="flex items-start gap-1.5 text-[11.5px] text-slate-600">
                    <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-jago-400" />
                    {p}
                  </li>
                ))}
              </ul>

              <span className={`${accent} mt-5 w-full !py-2.5 !text-[12.5px]`}>
                {cta} <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>

        {/* Live status strip */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-[12px]">
          <span className="flex items-center gap-1.5 font-bold text-red-600">
            <Radio className="h-3.5 w-3.5" /> Live {creator.displayName}
          </span>
          <span className="h-1 w-1 rounded-full bg-slate-300" />
          <span className="text-slate-600">
            {stats.count} donasi terverifikasi · {rupiah(stats.total)}
          </span>
          {pending > 0 && (
            <>
              <span className="h-1 w-1 rounded-full bg-slate-300" />
              <Link
                to="/kreator/donasi"
                className="flex items-center gap-1.5 font-bold text-amber-700 hover:underline"
              >
                <ShieldCheck className="h-3.5 w-3.5" /> {pending} perlu verifikasi
              </Link>
            </>
          )}
        </div>

        {/* Explainer */}
        <div className="mt-8 rounded-2xl border border-dashed border-jago-200 bg-jago-50/50 p-5">
          <h3 className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <Users className="h-4 w-4 text-jago-600" /> Bagaimana alurnya?
          </h3>
          <ol className="mt-2.5 space-y-1.5 text-[12.5px] leading-relaxed text-slate-600">
            <li>
              <b>1.</b> Penonton buka <b>Halaman Donasi</b>, isi nama + nominal + pesan, lalu bayar
              lewat QRIS.
            </li>
            <li>
              <b>2.</b> Kreator buka <b>Dashboard</b>, cocokkan mutasi, klik <b>Verifikasi</b>.
            </li>
            <li>
              <b>3.</b> Alert muncul di <b>Overlay OBS</b> yang terpasang di layar live.
            </li>
          </ol>
          <p className="mt-3 rounded-lg bg-white px-3 py-2 text-[11.5px] leading-relaxed text-slate-500">
            💡 Untuk mencoba cepat: buka <b>Halaman Donasi</b> dan <b>Overlay</b> di dua tab
            berbeda, lalu verifikasi donasi dari <b>Dashboard</b>.
          </p>
        </div>
      </main>
    </div>
  )
}
