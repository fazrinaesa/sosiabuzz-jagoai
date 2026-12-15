import { NavLink, Outlet, Link, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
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
  const { creator, stats, balance, logout } = useStore()
  const [open, setOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    const onResize = () => window.innerWidth >= 1024 && setOpen(false)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all
             ${
               isActive
                 ? 'bg-gradient-to-r from-jago-600 to-jago-700 text-white shadow-md shadow-jago-500/25'
                 : 'text-slate-600 hover:bg-jago-50/60 hover:text-jago-700'
             }`
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <span className="absolute -left-4 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-sawer-400" />
              )}
              <Icon className="h-[18px] w-[18px]" />
              <span className="flex-1">{label}</span>
              {label === 'Donasi' && stats.pendingCount > 0 && (
                <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {stats.pendingCount}
                </span>
              )}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200/70 bg-white/85 px-4 py-3 backdrop-blur-md lg:hidden">
        <button
          onClick={() => setOpen((v) => !v)}
          className="rounded-xl p-2 text-slate-600 transition hover:bg-jago-50 hover:text-jago-700"
          aria-label="Buka menu"
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <Link to="/kreator" className="flex items-center gap-2">
          <Logo compact />
        </Link>
        <span className="ml-auto flex items-center gap-2 rounded-full bg-jago-50 px-2.5 py-1 text-[11px] font-bold text-jago-700">
          {rupiah(balance.available, { compact: true })}
        </span>
      </div>

      <div className="mx-auto flex max-w-[1440px]">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-[264px] shrink-0 border-r border-slate-200/70 bg-white/95
            backdrop-blur-xl transition-transform duration-300 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0
            ${open ? 'translate-x-0' : '-translate-x-full'}`}
          aria-label="Navigasi kreator"
        >
          <div className="flex h-full flex-col px-4 py-5">
            <Link to="/" className="mb-6 hidden items-center gap-2 px-2 lg:flex">
              <Logo />
            </Link>

            <div className="mb-6 flex items-center gap-3 rounded-2xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white p-3 shadow-sm">
              <Avatar name={creator.displayName} emoji={creator.avatarEmoji} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900">
                  {creator.displayName}
                </p>
                <p className="truncate text-[11px] text-slate-500">@{creator.handle}</p>
              </div>
            </div>

            {nav}

            <div className="mt-auto space-y-1 pt-6">
              <Link
                to={`/${creator.handle}/tribe`}
                target="_blank"
                className="group flex items-center justify-between rounded-xl px-3 py-2 text-[12px] font-medium text-slate-600 transition hover:bg-jago-50 hover:text-jago-700"
              >
                <span className="flex items-center gap-2">
                  <ExternalLink className="h-3.5 w-3.5" /> Halaman publik
                </span>
              </Link>
              <Link
                to="/kreator/overlay"
                className="group flex items-center justify-between rounded-xl px-3 py-2 text-[12px] font-medium text-slate-600 transition hover:bg-jago-50 hover:text-jago-700"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5" /> URL overlay
                </span>
              </Link>
              <button
                onClick={logout}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" /> Keluar
              </button>
            </div>
          </div>
        </aside>

        {open && (
          <div
            className="fixed inset-0 z-30 bg-slate-950/20 backdrop-blur-sm lg:hidden"
            onClick={() => setOpen(false)}
            role="presentation"
          />
        )}

        {/* Main */}
        <main className="min-w-0 flex-1 pb-24 lg:pb-8">
          <header className="sticky top-0 z-20 hidden items-center justify-between border-b border-slate-200/70 bg-white/70 px-8 py-3.5 backdrop-blur-md lg:flex">
            <div className="flex items-center gap-2 text-[13px] font-medium text-slate-400">
              <span className="text-jago-600">JagoAI</span>
              <span className="text-slate-300">/</span>
              <span className="text-slate-700">
                {NAV.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)))?.label ??
                  'Dashboard'}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-full border border-slate-200/80 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-700 shadow-sm">
                <Wallet className="h-3.5 w-3.5 text-jago-600" />
                {rupiah(balance.available)}
              </div>
              <button className="relative rounded-xl p-2 text-slate-500 transition hover:bg-jago-50 hover:text-jago-700">
                <Bell className="h-[18px] w-[18px]" />
                {stats.pendingCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
                )}
              </button>
              <Avatar name={creator.displayName} emoji={creator.avatarEmoji} size="sm" />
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
      <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-jago-500 to-jago-700 text-[15px] text-white shadow-md shadow-jago-500/30">
        <span aria-hidden="true">🤖</span>
      </span>
      {!compact && (
        <span className="text-[16px] font-extrabold tracking-tight text-slate-900">
          JagoBuzz
          <span className="ml-1.5 align-top text-[9px] font-extrabold uppercase tracking-wider text-sawer-500">
            JagoAI
          </span>
        </span>
      )}
    </div>
  )
}
