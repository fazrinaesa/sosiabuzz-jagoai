import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  LogIn,
  UserPlus,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Eye,
  EyeOff,
  Check,
  ShieldCheck,
  Zap,
  Wallet,
} from 'lucide-react'
import { useStore } from '../store/StoreContext'
import { api } from '../lib/api'

/** Ikon Google (SVG inline — tidak butuh dependency tambahan). */
function GoogleIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
      />
    </svg>
  )
}

/** Kartu contoh alert — memperlihatkan nilai produk sebelum daftar. */
function AlertPreview() {
  return (
    <div className="relative w-full max-w-[300px]">
      <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-sawer-300 to-sawer-500 text-[13px] font-extrabold text-jago-950">
            N
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-extrabold text-white">Nisa</p>
            <p className="text-[10.5px] font-semibold text-white/50">baru saja</p>
          </div>
          <span className="shrink-0 rounded-lg bg-sawer-400 px-2 py-1 text-[11px] font-extrabold text-jago-950">
            Rp50.000
          </span>
        </div>
        <p className="mt-2.5 rounded-lg bg-white/10 px-2.5 py-2 text-[11.5px] leading-relaxed text-white/80">
          “Semangat live-nya, ditunggu part berikutnya! 🔥”
        </p>
        <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/15">
          <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-sawer-300 to-sawer-500" />
        </div>
      </div>

      {/* Kartu kecil mengambang — memberi kesan berlapis. */}
      <div className="absolute -bottom-5 -right-4 rounded-xl border border-white/15 bg-jago-900/90 px-3 py-2 shadow-lift backdrop-blur-md">
        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/40">
          <Wallet className="h-3 w-3" /> Saldo
        </p>
        <p className="mt-0.5 text-[14px] font-extrabold text-white">Rp1.842.500</p>
      </div>
    </div>
  )
}

const PERKS = [
  { icon: Zap, text: 'Alert tampil instan di OBS' },
  { icon: ShieldCheck, text: 'Pembayaran QRIS terverifikasi' },
  { icon: Wallet, text: 'Saldo & pencairan transparan' },
]

export default function LoginPage() {
  const { auth, apiEnabled } = useStore()
  const navigate = useNavigate()
  const [tab, setTab] = useState('login')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)
  const [showPass, setShowPass] = useState(false)
  const [form, setForm] = useState({ email: '', password: '', name: '' })
  const [googleReady, setGoogleReady] = useState(false)
  const [googleEnabled, setGoogleEnabled] = useState(null)
  const googleBtnRef = useRef(null)
  const [year] = useState(() => new Date().getFullYear())

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  /* ---- Callback Google (dideklarasikan sebelum dipakai) ---- */
  const handleGoogleResponse = useCallback(
    async (response) => {
      setBusy(true)
      setNotice(null)
      try {
        await auth.googleLogin(response.credential)
        navigate('/kreator')
      } catch (err) {
        setNotice({ type: 'err', text: err.message || 'Gagal masuk dengan Google' })
      } finally {
        setBusy(false)
      }
    },
    [auth, navigate],
  )

  /* ---- Cek konfigurasi Google di backend ---- */
  useEffect(() => {
    if (!apiEnabled) return
    api
      .googleConfig()
      .then(({ data }) => {
        setGoogleEnabled(data.enabled)
        if (!data.enabled) return
        const script = document.createElement('script')
        script.src = 'https://accounts.google.com/gsi/client'
        script.async = true
        script.defer = true
        script.onload = () => setGoogleReady(true)
        document.head.appendChild(script)
      })
      .catch(() => setGoogleEnabled(false))
  }, [apiEnabled])

  /* ---- Render tombol Google setelah GIS siap ---- */
  useEffect(() => {
    if (!googleReady || !googleBtnRef.current) return
    api
      .googleConfig()
      .then(({ data }) => {
        if (!data.client_id || !window.google) return
        window.google.accounts.id.initialize({
          client_id: data.client_id,
          callback: handleGoogleResponse,
        })
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'outline',
          size: 'large',
          width: '100%',
          text: 'continue_with',
          shape: 'pill',
          locale: 'id',
        })
      })
      .catch(() => {})
  }, [googleReady, handleGoogleResponse])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setNotice(null)
    try {
      if (tab === 'login') {
        await auth.login(form.email, form.password)
        navigate('/kreator')
      } else {
        await auth.register(form.email, form.password, form.name)
        setNotice({ type: 'ok', text: 'Akun dibuat. Verifikasi email dulu, lalu masuk.' })
        setTab('login')
      }
    } catch (err) {
      setNotice({ type: 'err', text: err.message || 'Terjadi kesalahan' })
    } finally {
      setBusy(false)
    }
  }

  if (!apiEnabled) {
    return (
      <div className="grid min-h-screen place-items-center bg-jago-950 px-6">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-7 text-center backdrop-blur">
          <AlertCircle className="mx-auto h-8 w-8 text-sawer-400" />
          <h1 className="mt-3 text-lg font-extrabold text-white">Mode demo aktif</h1>
          <p className="mt-2 text-sm leading-relaxed text-white/50">
            Aplikasi berjalan tanpa backend. Isi{' '}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-[11px] text-sawer-300">
              VITE_API_URL
            </code>{' '}
            di <code className="text-[11px] text-sawer-300">.env</code> lalu restart.
          </p>
          <Link to="/kreator" className="btn-primary mt-5 w-full justify-center">
            Masuk ke console demo
          </Link>
        </div>
      </div>
    )
  }

  const field =
    'w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-[13px] text-white placeholder:text-white/25 transition focus:border-jago-400/60 focus:bg-white/[0.07] focus:outline-none focus:ring-4 focus:ring-jago-500/10'

  return (
    <div className="relative min-h-screen bg-jago-950 lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* ============ Panel kiri: brand ============ */}
      <aside className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12">
        {/* Ornamen gradien */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 15% 0%, #2f5bb7 0%, transparent 55%), radial-gradient(ellipse 70% 55% at 90% 100%, #d97706 0%, transparent 50%), #131e3d',
          }}
        />
        <div className="pointer-events-none absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-jago-500/25 blur-[100px]" />
        <div className="pointer-events-none absolute -right-16 bottom-1/4 h-64 w-64 rounded-full bg-sawer-500/20 blur-[90px]" />

        <div className="relative">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-white/10 text-[18px] ring-1 ring-white/20 backdrop-blur">
              🤖
            </span>
            <span className="text-[17px] font-extrabold tracking-tight text-white">
              SosiaBuzz
              <span className="ml-1.5 rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-sawer-300">
                JagoAI
              </span>
            </span>
          </Link>
        </div>

        <div className="relative max-w-md">
          <h2 className="text-[34px] font-extrabold leading-[1.12] tracking-tight text-white">
            Ubah dukungan penonton
            <br />
            <span className="bg-gradient-to-r from-sawer-300 to-sawer-500 bg-clip-text text-transparent">
              jadi momen live.
            </span>
          </h2>
          <p className="mt-3.5 text-[13.5px] leading-relaxed text-white/55">
            Satu dashboard untuk mengelola donasi, memverifikasi pembayaran, dan menampilkan alert
            di layar siaran — tanpa pindah aplikasi.
          </p>

          <ul className="mt-7 space-y-2.5">
            {PERKS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2.5 text-[12.5px] text-white/70">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-white/10 ring-1 ring-white/10">
                  <Icon className="h-3 w-3 text-sawer-300" />
                </span>
                {text}
              </li>
            ))}
          </ul>

          <div className="mt-9">
            <AlertPreview />
          </div>
        </div>

        <p className="relative text-[11px] text-white/25">
          © {year} JagoBuzz · Ditenagai JagoAI Pay
        </p>
      </aside>

      {/* ============ Panel kanan: form ============ */}
      <main className="relative flex min-h-screen flex-col justify-center px-5 py-10 sm:px-10 lg:min-h-0 lg:py-12">
        {/* Ornamen mobile (panel kiri tersembunyi) */}
        <div className="pointer-events-none absolute inset-0 lg:hidden">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 90% 45% at 50% 0%, #2f5bb7 0%, transparent 60%), #131e3d',
            }}
          />
        </div>

        <div className="relative mx-auto w-full max-w-[400px]">
          {/* Brand untuk mobile */}
          <Link to="/" className="mb-7 flex items-center gap-2 lg:hidden">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-[16px] ring-1 ring-white/20">
              🤖
            </span>
            <span className="text-[15px] font-extrabold tracking-tight text-white">
              SosiaBuzz
              <span className="ml-1.5 rounded bg-white/10 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-sawer-300">
                JagoAI
              </span>
            </span>
          </Link>

          <h1 className="text-[24px] font-extrabold tracking-tight text-white">
            {tab === 'login' ? 'Masuk ke console' : 'Buat akun kreator'}
          </h1>
          <p className="mt-1.5 text-[13px] text-white/45">
            {tab === 'login'
              ? 'Kelola dukungan, saldo, dan overlay live kamu.'
              : 'Gratis. Butuh waktu kurang dari satu menit.'}
          </p>

          {/* Google */}
          {googleEnabled && (
            <div className="mt-6">
              <div ref={googleBtnRef} className="flex w-full justify-center [&>div]:w-full" />
              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/10" />
                <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-white/30">
                  atau
                </span>
                <div className="h-px flex-1 bg-white/10" />
              </div>
            </div>
          )}
          {googleEnabled === false && (
            <div className="mt-5 mb-1 flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
              <GoogleIcon className="mt-0.5 h-4 w-4 shrink-0 opacity-40" />
              <p className="text-[11.5px] leading-relaxed text-white/35">
                Login Google belum dikonfigurasi. Gunakan email & password di bawah.
              </p>
            </div>
          )}

          {/* Tab */}
          <div
            className={`flex gap-1 rounded-xl bg-white/[0.04] p-1 ring-1 ring-white/5 ${googleEnabled ? '' : 'mt-6'}`}
          >
            {[
              { id: 'login', label: 'Masuk' },
              { id: 'register', label: 'Daftar' },
            ].map(({ id, label }) => (
              <button
                key={id}
                onClick={() => {
                  setTab(id)
                  setNotice(null)
                }}
                className={`flex-1 rounded-lg px-3 py-2 text-[12.5px] font-bold transition
                  ${tab === id ? 'bg-white text-jago-950 shadow-sm' : 'text-white/45 hover:text-white/80'}`}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-5 space-y-3.5">
            {tab === 'register' && (
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-white/45">
                  Nama tampilan
                </label>
                <input
                  value={form.name}
                  onChange={set('name')}
                  required
                  minLength={2}
                  placeholder="Dimas Gaming"
                  className={field}
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-[11px] font-bold text-white/45">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={set('email')}
                required
                placeholder="kamu@email.com"
                autoComplete="email"
                className={field}
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <label className="text-[11px] font-bold text-white/45">Password</label>
                {tab === 'login' && (
                  <span className="text-[10.5px] font-semibold text-white/25">
                    minimal 8 karakter
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={form.password}
                  onChange={set('password')}
                  required
                  minLength={8}
                  placeholder="••••••••"
                  autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                  className={`${field} !pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-white/30 transition hover:bg-white/5 hover:text-white/70"
                >
                  {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {notice && (
              <p
                className={`flex items-start gap-1.5 rounded-xl px-3 py-2.5 text-[11.5px] leading-relaxed
                  ${notice.type === 'ok' ? 'bg-emerald-400/10 text-emerald-300' : 'bg-red-400/10 text-red-300'}`}
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {notice.text}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="group mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-jago-500 to-jago-600 px-4 py-3 text-[13px] font-extrabold text-white shadow-lg shadow-jago-900/40 ring-1 ring-inset ring-white/10 transition hover:from-jago-400 hover:to-jago-500 active:scale-[0.99] disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : tab === 'login' ? (
                <LogIn className="h-3.5 w-3.5" />
              ) : (
                <UserPlus className="h-3.5 w-3.5" />
              )}
              {tab === 'login' ? 'Masuk' : 'Buat akun'}
            </button>
          </form>

          <p className="mt-6 text-center text-[11.5px] text-white/35">
            {tab === 'login' ? (
              <>
                Belum punya akun?{' '}
                <button
                  onClick={() => setTab('register')}
                  className="font-bold text-sawer-300 transition hover:text-sawer-200"
                >
                  Daftar gratis
                </button>
              </>
            ) : (
              <>
                Sudah punya akun?{' '}
                <button
                  onClick={() => setTab('login')}
                  className="font-bold text-sawer-300 transition hover:text-sawer-200"
                >
                  Masuk
                </button>
              </>
            )}
          </p>

          <div className="mt-7 border-t border-white/[0.07] pt-5">
            <Link
              to="/start"
              className="flex items-center justify-center gap-1.5 text-[11.5px] font-semibold text-white/30 transition hover:text-white/60"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke pemilih peran
            </Link>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-[10.5px] text-white/20">
              <Check className="h-3 w-3" /> Data terenkripsi · Tanpa biaya pendaftaran
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
