import { NavLink, Outlet, Link, useLocation } from 'react-router-dom'
import { useState } from 'react'
import {
  LayoutDashboard,
  Wallet,
  Users,
  MonitorPlay,
  Settings,
  BarChart3,
  ExternalLink,
  Menu,
  X,
  Bell,
  LogOut,
  Sparkles,
  Banknote,
  Target,
} from 'lucide-react'
import Avatar from '../components/Avatar'
import { useStore } from '../store/StoreContext'
import { rupiah } from '../lib/format'

const NAV = [
  { to: '/kreator', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/kreator/donasi', label: 'Donasi', icon: Wallet },
  { to: '/kreator/pendukung', label: 'Pendukung', icon: Users },
  { to: '/kreator/saldo', label: 'Saldo', icon: Banknote },
  { to: '/kreator/target', label: 'Target', icon: Target },
  { to: '/kreator/overlay', label: 'Overlay Live', icon: MonitorPlay },
  { to: '/kreator/analitik', label: 'Analitik', icon: BarChart3 },
  { to: '/kreator/pengaturan', label: 'Pengaturan', icon: Settings },
]

export default function CreatorLayout() {
  const { creator, stats, balance } = useStore()
  const [open, setOpen] = useState(false)
  const location = useLocation()

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition
             ${
               isActive
                 ? 'bg-jago-600 text-white shadow-sm'
                 : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
             }`
          }
        >
          <Icon className="h-[18px] w-[18px]" />
          <span className="flex-1">{label}</span>
          {label === 'Donasi' && stats.pendingCount > 0 && (
            <span className="rounded-full bg-sawer-400 px-1.5 py-0.5 text-[10px] font-extrabold text-jago-950">
              {stats.pendingCount}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  )

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <button
          onClick={() => setOpen((v) => !v)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Buka menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <Link to="/kreator" className="flex items-center gap-2">
          <Logo />
        </Link>
        <span className="ml-auto flex items-center gap-2 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {rupiah(balance.available, { compact: true })}
        </span>
      </div>

      <div className="mx-auto flex max-w-[1400px]">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-[264px] shrink-0 border-r border-slate-200 bg-white
            transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0
            ${open ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <div className="flex h-full flex-col px-4 py-5">
            <Link to="/" className="mb-7 hidden items-center gap-2 px-2 lg:flex">
              <Logo />
            </Link>

            <div className="mb-6 flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
              <Avatar name={creator.displayName} emoji={creator.avatarEmoji} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-extrabold text-slate-900">
                  {creator.displayName}
                </p>
                <p className="truncate text-[11px] text-slate-500">@{creator.handle}</p>
              </div>
              <span className="chip bg-emerald-100 text-emerald-700">Owner</span>
            </div>

            {nav}

            <div className="mt-auto space-y-3 pt-6">
              <Link
                to={`/${creator.handle}/tribe`}
                target="_blank"
                className="flex items-center justify-between rounded-xl border border-dashed border-jago-200 bg-jago-50/60 px-3 py-2.5 text-[12px] font-bold text-jago-700 transition hover:bg-jago-50"
              >
                <span>Lihat halaman publik</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/kreator/overlay"
                className="flex items-center justify-between rounded-xl border border-dashed border-slate-200 px-3 py-2.5 text-[12px] font-bold text-slate-600 transition hover:bg-slate-50"
              >
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" /> Salin URL overlay
                </span>
                <MonitorPlay className="h-3.5 w-3.5" />
              </Link>
              <button className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-slate-500 transition hover:bg-rose-50 hover:text-rose-600">
                <LogOut className="h-4 w-4" /> Keluar
              </button>
            </div>
          </div>
        </aside>

        {open && (
          <div
            className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
            onClick={() => setOpen(false)}
            role="presentation"
          />
        )}

        {/* Main */}
        {/* pb-24 memberi ruang untuk tombol "Pindah peran" yang melayang di
            bawah-tengah, agar tidak menutupi konten terakhir halaman. */}
        <main className="min-w-0 flex-1 pb-24">
          <header className="sticky top-0 z-20 hidden border-b border-slate-200 bg-white/80 px-8 py-3.5 backdrop-blur lg:block">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-slate-400">
                <span>JagoAI</span>
                <span>/</span>
                <span className="text-slate-700">
                  {NAV.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)))?.label ??
                    'Dashboard'}
                </span>
              </div>

              <div className="ml-auto flex items-center gap-2">
                <div className="hidden items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-[12px] font-bold text-slate-600 sm:flex">
                  <Wallet className="h-3.5 w-3.5 text-jago-600" />
                  Saldo {rupiah(balance.available)}
                </div>
                <button className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100">
                  <Bell className="h-[18px] w-[18px]" />
                  {stats.pendingCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
                  )}
                </button>
                <Avatar name={creator.displayName} emoji={creator.avatarEmoji} size="sm" />
              </div>
            </div>
          </header>

          <div className="px-4 py-6 sm:px-6 lg:px-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

export function Logo({ compact = false }) {
  return (
    <div className="flex items-center gap-2">
      <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-gradient-to-br from-jago-400 to-jago-700 text-[15px] shadow-sm">
        <span aria-hidden="true">🤖</span>
      </span>
      {!compact && (
        <span className="text-[15px] font-extrabold tracking-tight text-slate-900">
          SosiaBuzz
          <span className="ml-1 rounded bg-jago-100 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-jago-700">
            JagoAI
          </span>
        </span>
      )}
    </div>
  )
}
