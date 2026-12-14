import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  Sparkles,
  LogIn,
  UserPlus,
  AlertCircle,
  Loader2,
  ArrowLeft,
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

export default function LoginPage() {
  const { auth, apiEnabled } = useStore()
  const navigate = useNavigate()
  const [tab, setTab] = useState('login')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)
  const [form, setForm] = useState({ email: '', password: '', name: '' })
  const [googleReady, setGoogleReady] = useState(false)
  const [googleEnabled, setGoogleEnabled] = useState(false)
  const googleBtnRef = useRef(null)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  /* ---- Cek apakah Google login aktif di backend ---- */
  useEffect(() => {
    if (!apiEnabled) return
    api
      .googleConfig()
      .then(({ data }) => {
        setGoogleEnabled(data.enabled)
        if (data.enabled && data.client_id) {
          // Muat Google Identity Services.
          const script = document.createElement('script')
          script.src = 'https://accounts.google.com/gsi/client'
          script.async = true
          script.defer = true
          script.onload = () => setGoogleReady(true)
          document.head.appendChild(script)
        }
      })
      .catch(() => {})
  }, [apiEnabled])

  /* ---- Callback dari Google Sign-In ---- */
  // Dideklarasikan sebelum dipakai, agar tidak ada init-order issue.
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
        setNotice({
          type: 'ok',
          text: 'Akun dibuat. Verifikasi email dulu, lalu masuk.',
        })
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
      <div className="grid min-h-screen place-items-center bg-slate-950 px-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-amber-400" />
          <h1 className="mt-3 text-lg font-extrabold text-white">Mode demo aktif</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Aplikasi berjalan tanpa backend. Untuk memakai API, isi{' '}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] text-amber-300">
              VITE_API_URL
            </code>{' '}
            di file <code className="text-[11px] text-amber-300">.env</code> lalu restart dev server.
          </p>
          <Link to="/kreator" className="btn-primary mt-5 w-full justify-center">
            Masuk ke console demo
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="grid min-h-screen place-items-center bg-slate-950 px-6 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-2 text-white">
          <Sparkles className="h-5 w-5 text-jago-400" />
          <span className="text-lg font-extrabold tracking-tight">
            JagoBuzz <span className="text-jago-400">Console</span>
          </span>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          {/* Google Sign-In */}
          {googleEnabled && (
            <div className="mb-5">
              <div ref={googleBtnRef} className="flex w-full justify-center [&>div]:w-full" />
              {busy && (
                <p className="mt-2 flex items-center justify-center gap-1.5 text-[11.5px] text-slate-400">
                  <Loader2 className="h-3 w-3 animate-spin" /> Memproses…
                </p>
              )}
              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-800" />
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  atau
                </span>
                <div className="h-px flex-1 bg-slate-800" />
              </div>
            </div>
          )}

          {/* Google belum dikonfigurasi — tampilkan pesan halus */}
          {googleEnabled === false && (
            <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-800/40 px-3.5 py-2.5 text-[11.5px] text-slate-400">
              <GoogleIcon className="h-4 w-4 shrink-0 opacity-50" />
              Login Google belum dikonfigurasi. Hubungi admin untuk mengaktifkan.
            </div>
          )}

          <div className="mb-5 flex gap-1 rounded-xl bg-slate-800/70 p-1">
            {[
              { id: 'login', label: 'Masuk', icon: LogIn },
              { id: 'register', label: 'Daftar', icon: UserPlus },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => {
                  setTab(id)
                  setNotice(null)
                }}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[12.5px] font-bold transition
                  ${tab === id ? 'bg-jago-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-3.5">
            {tab === 'register' && (
              <div>
                <label className="mb-1 block text-[11.5px] font-bold text-slate-400">
                  Nama tampilan
                </label>
                <input
                  value={form.name}
                  onChange={set('name')}
                  required
                  minLength={2}
                  placeholder="Dimas Gaming"
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-500 focus:border-jago-500 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-[11.5px] font-bold text-slate-400">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={set('email')}
                required
                placeholder="kamu@email.com"
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-500 focus:border-jago-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-bold text-slate-400">Password</label>
              <input
                type="password"
                value={form.password}
                onChange={set('password')}
                required
                minLength={8}
                placeholder="minimal 8 karakter"
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-500 focus:border-jago-500 focus:outline-none"
              />
            </div>

            {notice && (
              <p
                className={`flex items-start gap-1.5 rounded-lg px-3 py-2 text-[11.5px] leading-relaxed
                  ${notice.type === 'ok' ? 'bg-emerald-500/10 text-emerald-300' : 'bg-red-500/10 text-red-300'}`}
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {notice.text}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-jago-600 px-4 py-2.5 text-[13px] font-extrabold text-white transition hover:bg-jago-700 disabled:opacity-60"
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {tab === 'login' ? 'Masuk' : 'Buat akun'}
            </button>
          </form>

          <p className="mt-4 text-center text-[11px] leading-relaxed text-slate-500">
            {tab === 'login' ? (
              <>
                Belum punya akun?{' '}
                <button onClick={() => setTab('register')} className="font-bold text-jago-400">
                  Daftar
                </button>
              </>
            ) : (
              'Email harus diverifikasi sebelum bisa masuk.'
            )}
          </p>
        </div>

        <Link
          to="/start"
          className="mt-4 flex items-center justify-center gap-1.5 text-[11.5px] font-semibold text-slate-500 transition hover:text-slate-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke pemilih peran
        </Link>
      </div>
    </div>
  )
}
