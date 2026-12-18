import { NavLink, Outlet, Link, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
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
  Banknote,
  Target,
  Heart,
  ChevronDown,
  LayoutGrid,
  Palette,
} from 'lucide-react'
import Avatar from '../components/Avatar'
import { useStore } from '../store/StoreContext'
import { rupiah } from '../lib/format'

const GROUPS = [
  {
    title: 'Ikhtisar',
    items: [
      { to: '/kreator', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/kreator/donasi', label: 'Donasi', icon: Wallet, badge: 'pending' },
      { to: '/kreator/pendukung', label: 'Pendukung', icon: Users },
      { to: '/kreator/analitik', label: 'Analitik', icon: BarChart3 },
    ],
  },
  {
    title: 'Kelola',
    items: [
      { to: '/kreator/saldo', label: 'Saldo', icon: Banknote },
      { to: '/kreator/target', label: 'Target', icon: Target },
      { to: '/kreator/tampilan', label: 'Tampilan', icon: Palette },
      { to: '/kreator/overlay', label: 'Overlay Live', icon: MonitorPlay },
      { to: '/kreator/pengaturan', label: 'Pengaturan', icon: Settings },
    ],
  },
]

const ALL = GROUPS.flatMap((g) => g.items)

function NavItem({ item, pendingCount, onNavigate }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        `group relative flex items-center gap-3 rounded-xl px-3 py-[7px] text-[13px] font-semibold transition-all duration-150
         ${
           isActive
             ? 'bg-jago-600 text-white shadow-[0_6px_16px_-6px_rgb(47_91_183/0.7)]'
             : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
         }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={`h-[17px] w-[17px] transition-transform group-hover:scale-110 ${
              isActive ? 'text-white' : 'text-slate-400 group-hover:text-jago-600'
            }`}
          />
          <span className="flex-1">{item.label}</span>
          {item.badge === 'pending' && pendingCount > 0 && (
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                isActive ? 'bg-white/25 text-white' : 'bg-sawer-100 text-sawer-600'
              }`}
            >
              {pendingCount}
            </span>
          )}
        </>
      )}
    </NavLink>
  )
}

export default function CreatorLayout() {
  const { creator, stats, balance, logout } = useStore()
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const location = useLocation()

  useEffect(() => {
    const onResize = () => window.innerWidth >= 1024 && setOpen(false)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const activeLabel = ALL.find((n) =>
    n.end ? location.pathname === n.to : location.pathname.startsWith(n.to),
  )?.label

  return (
    <div className="min-h-screen bg-[#f6f7fb]">
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center gap-2 border-b border-slate-200/80 bg-white/90 px-4 py-2.5 backdrop-blur-xl lg:hidden">
        <button
          onClick={() => setOpen((v) => !v)}
          className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100"
          aria-label="Buka menu"
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <Link to="/kreator" className="flex items-center gap-2">
          <Logo compact />
        </Link>
        <span className="ml-auto rounded-full bg-jago-50 px-2.5 py-1 text-[11px] font-bold text-jago-700 num">
          {rupiah(balance.available, { compact: true })}
        </span>
      </div>

      <div className="flex">
        {/* Rail latar: sidebar sticky hanya setinggi viewport, jadi kolom putih
            di belakangnya dijaga agar tidak terlihat terpotong saat scroll. */}
        <div className="pointer-events-none fixed inset-y-0 left-0 z-0 hidden w-[252px] border-r border-slate-200/80 bg-white lg:block" />

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-[252px] shrink-0 flex-col border-r border-slate-200/80 bg-white
            transition-transform duration-300 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0
            ${open ? 'translate-x-0' : '-translate-x-full'}`}
          aria-label="Navigasi kreator"
        >
          <div className="flex items-center gap-2 px-5 pb-4 pt-5">
            <Link to="/" className="flex items-center gap-2">
              <Logo />
            </Link>
          </div>

          {/* Kartu profil ringkas */}
          <div className="mx-3 mb-4 flex items-center gap-3 rounded-2xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white p-2.5">
            <Avatar name={creator.displayName} emoji={creator.avatarEmoji} size="md" />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 truncate text-[13px] font-bold text-slate-900">
                {creator.displayName}
              </p>
              <p className="truncate text-[11px] text-slate-500">@{creator.handle}</p>
            </div>
            {creator.isLive && (
              <span className="flex items-center gap-1 rounded-full bg-red-50 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-red-600">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
                Live
              </span>
            )}
          </div>

          <nav className="scroll-slim flex-1 space-y-3 overflow-y-auto px-3 pb-2">
            {GROUPS.map((group) => (
              <div key={group.title}>
                <p className="eyebrow px-3 pb-1">{group.title}</p>
                <div className="space-y-0.5">
                  {group.items.map((item) => (
                    <NavItem
                      key={item.to}
                      item={item}
                      pendingCount={stats.pendingCount}
                      onNavigate={() => setOpen(false)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </nav>

          <div className="space-y-0.5 border-t border-slate-100 px-3 py-3">
            <Link
              to={`/${creator.handle}/tribe`}
              target="_blank"
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <Heart className="h-3.5 w-3.5 text-slate-400" /> Halaman donasi
              <ExternalLink className="ml-auto h-3 w-3 text-slate-300" />
            </Link>
            <button
              onClick={logout}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px] font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <LogOut className="h-3.5 w-3.5" /> Keluar
            </button>
          </div>
        </aside>

        {open && (
          <div
            className="fixed inset-0 z-30 bg-slate-950/25 backdrop-blur-sm lg:hidden"
            onClick={() => setOpen(false)}
            role="presentation"
          />
        )}

        {/* Main */}
        <main className="min-w-0 flex-1 pb-24 lg:pb-10">
          <header className="sticky top-0 z-20 hidden h-14 items-center gap-3 border-b border-slate-200/80 bg-white/80 px-6 backdrop-blur-xl lg:flex xl:px-8">
            <div className="flex items-center gap-2 text-[13px] font-medium">
              <span className="text-slate-400">Kreator</span>
              <span className="text-slate-300">/</span>
              <span className="font-bold text-slate-900">{activeLabel ?? 'Dashboard'}</span>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <Link
                to="/kreator/saldo"
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-bold text-slate-700 transition hover:border-jago-200 hover:bg-jago-50"
              >
                <Wallet className="h-3.5 w-3.5 text-jago-600" />
                <span className="num">{rupiah(balance.available)}</span>
              </Link>

              <Link
                to="/kreator/donasi"
                className="relative rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                aria-label="Donasi perlu verifikasi"
              >
                <Bell className="h-[18px] w-[18px]" />
                {stats.pendingCount > 0 && (
                  <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white ring-2 ring-white">
                    {stats.pendingCount}
                  </span>
                )}
              </Link>

              {/* Menu peran + akun digabung supaya tidak ada tombol melayang */}
              <div className="relative">
                <button
                  onClick={() => setMenu((v) => !v)}
                  className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-2.5 transition hover:border-slate-300 hover:shadow-sm"
                  aria-expanded={menu}
                  aria-label="Menu akun dan peran"
                >
                  <Avatar name={creator.displayName} emoji={creator.avatarEmoji} size="sm" />
                  <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition ${menu ? 'rotate-180' : ''}`} />
                </button>

                {menu && (
                  <div className="absolute right-0 top-[calc(100%+8px)] w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lift animate-float-in">
                    <div className="border-b border-slate-100 px-4 py-3">
                      <p className="text-[13px] font-bold text-slate-900">{creator.displayName}</p>
                      <p className="text-[11px] text-slate-500">@{creator.handle}</p>
                    </div>
                    <div className="p-1.5">
                      <p className="eyebrow px-2.5 pb-1 pt-1.5">Pindah peran</p>
                      <Link
                        to="/kreator"
                        onClick={() => setMenu(false)}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] font-semibold text-jago-700 hover:bg-jago-50"
                      >
                        <LayoutGrid className="h-4 w-4" /> Dashboard kreator
                      </Link>
                      <Link
                        to={`/${creator.handle}/tribe`}
                        onClick={() => setMenu(false)}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] font-medium text-slate-600 hover:bg-slate-50"
                      >
                        <Heart className="h-4 w-4" /> Halaman donasi
                      </Link>
                      <Link
                        to={`/overlay/${creator.handle}`}
                        target="_blank"
                        onClick={() => setMenu(false)}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] font-medium text-slate-600 hover:bg-slate-50"
                      >
                        <MonitorPlay className="h-4 w-4" /> Overlay OBS
                      </Link>
                    </div>
                  </div>
                )}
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
      <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-jago-500 to-jago-700 text-[15px] text-white shadow-[0_4px_12px_-2px_rgb(47_91_183/0.6)]">
        <span aria-hidden="true">🤖</span>
      </span>
      {!compact && (
        <span className="text-[15px] font-extrabold tracking-tight text-slate-900">
          JagoBuzz
          <span className="ml-1.5 align-top text-[9px] font-extrabold uppercase tracking-wider text-sawer-500">
            JagoAI
          </span>
        </span>
      )}
    </div>
  )
}
