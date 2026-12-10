import { Link } from 'react-router-dom'
import {
  Heart,
  MonitorPlay,
  Zap,
  ShieldCheck,
  QrCode,
  ArrowRight,
  Radio,
  Wallet,
  Sparkles,
  Check,
  ChevronRight,
} from 'lucide-react'
import { useStore } from '../store/StoreContext'
import { rupiah } from '../lib/format'

const FEATURES = [
  {
    icon: Heart,
    title: 'Halaman donasi',
    desc: 'Penonton isi nama, nominal, dan pesan. Selesai dalam 30 detik.',
  },
  {
    icon: MonitorPlay,
    title: 'Overlay OBS',
    desc: 'Alert tampil otomatis di layar live lewat Browser Source.',
  },
  {
    icon: QrCode,
    title: 'QRIS satu kode',
    desc: 'OVO, ShopeePay, DANA, GoPay, m-banking — semua bisa scan.',
  },
  {
    icon: ShieldCheck,
    title: 'Verifikasi moderator',
    desc: 'Moderator cek mutasi lalu klik Verifikasi. Alert langsung tampil.',
  },
]

const STEPS = [
  { n: '01', title: 'Penonton isi form', desc: 'Nama, nominal, dan pesan dukungan.' },
  { n: '02', title: 'Bayar lewat QRIS', desc: 'Scan dari e-wallet atau m-banking apa pun.' },
  { n: '03', title: 'Moderator verifikasi', desc: 'Cocokkan mutasi, klik Verifikasi.' },
  { n: '04', title: 'Alert tampil di live', desc: 'Muncul di overlay OBS dalam hitungan detik.' },
]

export default function LandingPage() {
  const { creator } = useStore()

  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-5 py-3.5">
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

          <nav className="ml-auto hidden items-center gap-1 md:flex">
            {[
              ['Fitur', '#fitur'],
              ['Cara kerja', '#cara-kerja'],
              ['Overlay', '#overlay'],
            ].map(([label, href]) => (
              <a
                key={label}
                href={href}
                className="rounded-lg px-3 py-2 text-[13px] font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2 md:ml-3">
            <Link
              to={`/${creator.handle}/tribe`}
              className="hidden rounded-xl px-3 py-2 text-[13px] font-bold text-slate-600 transition hover:bg-slate-100 sm:block"
            >
              Halaman publik
            </Link>
            <Link to="/admin" className="btn-primary !py-2 !text-[13px]">
              Masuk console
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-jago-50/80 via-white to-white" />
        <div className="absolute left-1/2 top-0 -z-10 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-jago-200/30 blur-[120px]" />

        <div className="mx-auto max-w-6xl px-5 pb-16 pt-14 text-center sm:pt-20">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-jago-200 bg-white px-3.5 py-1.5 text-[12px] font-bold text-jago-700 shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-sawer-500" />
            Sawer &amp; donasi untuk live streaming
          </div>

          <h1 className="mx-auto mt-5 max-w-3xl text-[34px] font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-[52px]">
            Terima dukungan penonton,
            <span className="bg-gradient-to-r from-jago-600 to-jago-400 bg-clip-text text-transparent">
              {' '}langsung tampil di live
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-slate-600 sm:text-base">
            Halaman donasi + overlay alert + verifikasi moderator. Tanpa perlu payment gateway
            rumit — cukup QRIS.
          </p>

          <div className="mt-7 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
            <Link
              to={`/${creator.handle}/tribe`}
              className="btn-accent w-full !rounded-full !px-6 !py-3.5 !text-[15px] sm:w-auto"
            >
              <Heart className="h-[18px] w-[18px]" /> Coba halaman donasi
            </Link>
            <Link
              to="/admin"
              className="btn-ghost w-full !rounded-full !px-6 !py-3.5 !text-[15px] sm:w-auto"
            >
              Buka dashboard kreator <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11.5px] text-slate-400">
            <Check className="h-3 w-3 text-emerald-500" /> Gratis untuk kreator · Tanpa kartu kredit
          </p>

          {/* Mock preview */}
          <div className="relative mx-auto mt-12 max-w-4xl">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lift">
              <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span className="ml-3 truncate rounded-md bg-white px-2 py-0.5 text-[10.5px] text-slate-400">
                  sosiabuzz.jagoai.dev/{creator.handle}/tribe
                </span>
              </div>
              <div className="grid gap-0 sm:grid-cols-2">
                <div className="border-b border-slate-100 p-5 text-left sm:border-b-0 sm:border-r">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-jago-400 to-jago-700 text-lg">
                      🤖
                    </span>
                    <div>
                      <p className="text-[13px] font-extrabold text-slate-900">{creator.displayName}</p>
                      <p className="text-[11px] text-slate-400">@{creator.handle}</p>
                    </div>
                    <span className="chip ml-auto bg-red-50 text-red-600">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" /> Live
                    </span>
                  </div>
                  <div className="mt-3 rounded-xl border border-slate-200 p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Target dukungan
                    </p>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full w-[63%] rounded-full bg-gradient-to-r from-sawer-400 to-sawer-500" />
                    </div>
                    <p className="mt-1 text-[11px] font-bold text-slate-600">
                      {rupiah(creator.goal.current, { compact: true })} /{' '}
                      {rupiah(creator.goal.target, { compact: true })}
                    </p>
                  </div>
                  <div className="mt-2.5 space-y-1.5">
                    {['Nisa', 'Dewi', 'Yoga'].map((n, i) => (
                      <div
                        key={n}
                        className="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5"
                      >
                        <span className="grid h-5 w-5 place-items-center rounded-full bg-jago-500 text-[8px] font-extrabold text-white">
                          {n[0]}
                        </span>
                        <span className="text-[11px] font-bold text-slate-700">{n}</span>
                        <span className="ml-auto text-[10.5px] font-extrabold text-slate-500">
                          {rupiah([10000, 100000, 15000][i], { compact: true })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="relative grid place-items-center bg-gradient-to-br from-slate-900 via-jago-950 to-slate-950 p-6">
                  <div className="w-full rounded-xl border border-white/10 bg-white/10 p-3 backdrop-blur">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-9 w-9 place-items-center rounded-lg bg-jago-400 text-[13px] font-extrabold text-white">
                        N
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12px] font-extrabold text-white">
                          Nisa{' '}
                          <span className="ml-1 rounded bg-sawer-400 px-1.5 py-0.5 text-[10px] text-jago-950">
                            Rp10.000
                          </span>
                        </p>
                        <p className="truncate text-[11px] text-white/70">Makasih live-nya!</p>
                      </div>
                    </div>
                  </div>
                  <p className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-white/40">
                    Overlay alert · OBS
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="fitur" className="border-t border-slate-100 bg-slate-50/60 py-16">
        <div className="mx-auto max-w-6xl px-5">
          <div className="max-w-xl">
            <p className="text-[12px] font-extrabold uppercase tracking-wider text-jago-600">
              Fitur
            </p>
            <h2 className="mt-2 text-[26px] font-extrabold tracking-tight text-slate-900 sm:text-[32px]">
              Semua yang dibutuhkan untuk sawer live
            </h2>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="card p-5 transition hover:-translate-y-0.5 hover:shadow-lift"
              >
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-jago-50 text-jago-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3.5 text-[14px] font-extrabold text-slate-900">{title}</h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-500">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="cara-kerja" className="py-16">
        <div className="mx-auto max-w-6xl px-5">
          <div className="max-w-xl">
            <p className="text-[12px] font-extrabold uppercase tracking-wider text-jago-600">
              Cara kerja
            </p>
            <h2 className="mt-2 text-[26px] font-extrabold tracking-tight text-slate-900 sm:text-[32px]">
              Empat langkah, tanpa ribet
            </h2>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <div key={s.n} className="relative">
                <div className="card h-full p-5">
                  <span className="text-[11px] font-extrabold tracking-widest text-jago-300">
                    {s.n}
                  </span>
                  <h3 className="mt-2 text-[14px] font-extrabold text-slate-900">{s.title}</h3>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-500">{s.desc}</p>
                </div>
                {i < STEPS.length - 1 && (
                  <ChevronRight className="absolute -right-2.5 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-slate-300 lg:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Overlay band */}
      <section id="overlay" className="bg-slate-950 py-16">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 lg:grid-cols-2">
          <div>
            <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-sawer-400">
              <Radio className="h-3.5 w-3.5" /> Overlay live
            </p>
            <h2 className="mt-2 text-[26px] font-extrabold tracking-tight text-white sm:text-[32px]">
              Pasang sekali di OBS, pakai selamanya
            </h2>
            <p className="mt-3 max-w-md text-[14px] leading-relaxed text-slate-400">
              Salin URL overlay, tempel sebagai Browser Source 1920×1080. Alert muncul otomatis
              setiap ada donasi terverifikasi — lengkap dengan nama, nominal, dan pesan.
            </p>
            <ul className="mt-5 space-y-2.5">
              {[
                'Latar transparan, siap compositing',
                'Tema warna bisa diganti kapan saja',
                'Antrean alert — tidak saling menimpa',
                'Tombol replay untuk alert yang terlewat',
              ].map((t) => (
                <li key={t} className="flex items-start gap-2 text-[13px] text-slate-300">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  {t}
                </li>
              ))}
            </ul>
            <Link
              to="/admin/overlay"
              className="btn-accent mt-6 !rounded-full !px-5 !py-3 !text-[13.5px]"
            >
              <MonitorPlay className="h-4 w-4" /> Atur overlay
            </Link>
          </div>

          <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-jago-900 to-slate-950 p-6">
            <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:36px_36px]" />
            <div className="relative flex h-full flex-col justify-end gap-2">
              {[
                { name: 'Dewi', amount: 'Rp100.000', msg: 'Buat beli GPU! 🔥', c: 'bg-sawer-400' },
                { name: 'Nisa', amount: 'Rp10.000', msg: 'Makasih live-nya!', c: 'bg-jago-400' },
              ].map((a) => (
                <div
                  key={a.name}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/10 px-3.5 py-2.5 backdrop-blur"
                >
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[11px] font-extrabold text-jago-950 ${a.c}`}
                  >
                    {a.name[0]}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12px] font-extrabold text-white">
                      {a.name}{' '}
                      <span className="ml-1 rounded bg-white/15 px-1.5 py-0.5 text-[10px]">
                        {a.amount}
                      </span>
                    </p>
                    <p className="truncate text-[11px] text-white/70">{a.msg}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16">
        <div className="mx-auto max-w-3xl px-5 text-center">
          <h2 className="text-[26px] font-extrabold tracking-tight text-slate-900 sm:text-[32px]">
            Siap mulai terima dukungan?
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[14px] text-slate-600">
            Buka dashboard, atur nominal minimum, lalu bagikan halaman donasi ke penonton.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
            <Link
              to="/admin"
              className="btn-primary w-full !rounded-full !px-6 !py-3.5 !text-[15px] sm:w-auto"
            >
              <Wallet className="h-4 w-4" /> Buka dashboard
            </Link>
            <Link
              to={`/${creator.handle}/tribe`}
              className="btn-ghost w-full !rounded-full !px-6 !py-3.5 !text-[15px] sm:w-auto"
            >
              Lihat halaman donasi
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-100 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 sm:flex-row">
          <p className="text-[11.5px] text-slate-400">
            © 2025 SosiaBuzz JagoAI · Prototipe frontend
          </p>
          <p className="text-[11.5px] text-slate-400">
            Pembayaran oleh JagoAI Pay · QRIS
          </p>
        </div>
      </footer>
    </div>
  )
}
