import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LayoutGrid, Heart, LayoutDashboard, MonitorPlay, X } from 'lucide-react'
import { useStore } from '../store/StoreContext'

/**
 * Floating role switcher — the one control that makes the three surfaces feel
 * like a single app instead of three disconnected links.
 */
export default function RoleSwitcher() {
  const { creator, stats } = useStore()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  // Hidden on the overlay (must stay clean for OBS), on the chooser itself,
  // and on auth — kamu belum masuk, jadi belum ada peran untuk dipindah.
  if (pathname.startsWith('/overlay') || pathname === '/start' || pathname === '/masuk') return null

  const items = [
    { to: `/${creator.handle}/tribe`, label: 'Halaman Donasi', sub: 'Sisi penonton', icon: Heart },
    { to: '/kreator', label: 'Dashboard Kreator', sub: 'Sisi kreator', icon: LayoutDashboard },
    {
      to: `/overlay/${creator.handle}`,
      label: 'Overlay OBS',
      sub: 'Layar live',
      icon: MonitorPlay,
      external: true,
    },
  ]

  const current = items.find((i) =>
    i.to === '/kreator' ? pathname.startsWith('/kreator') : pathname === i.to,
  )

  return (
    <div className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 flex-col items-center gap-2 print:hidden">
      {open && (
        <div className="w-[248px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lift animate-float-in">
          <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5">
            <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
              Pindah peran
            </p>
            <button
              onClick={() => setOpen(false)}
              className="rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Tutup"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="p-1.5">
            {items.map(({ to, label, sub, icon: Icon, external }) => {
              const active = current?.to === to
              return (
                <Link
                  key={to}
                  to={to}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noreferrer' : undefined}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 transition
                    ${active ? 'bg-jago-50 text-jago-700' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-bold">{label}</span>
                    <span className="block text-[10.5px] text-slate-400">{sub}</span>
                  </span>
                  {label === 'Dashboard Kreator' && stats.pendingCount > 0 && (
                    <span className="shrink-0 rounded-full bg-sawer-400 px-1.5 py-0.5 text-[9.5px] font-extrabold text-jago-950">
                      {stats.pendingCount}
                    </span>
                  )}
                </Link>
              )
            })}
          </div>

          <Link
            to="/start"
            onClick={() => setOpen(false)}
            className="block border-t border-slate-100 px-3.5 py-2.5 text-[11.5px] font-bold text-slate-500 transition hover:bg-slate-50 hover:text-jago-700"
          >
            ← Kembali ke pemilih peran
          </Link>
        </div>
      )}

      {/* Dijangkarkan ke bawah-tengah, bukan kanan-bawah: di halaman dengan
          tabel lebar, pojok kanan menutupi kolom Aksi. */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full bg-slate-900 px-3.5 py-2.5 text-[12px] font-bold text-white shadow-lift transition hover:bg-slate-800"
        aria-expanded={open}
        aria-label="Pindah peran"
      >
        <LayoutGrid className="h-4 w-4" />
        <span className="hidden sm:inline">{current?.label ?? 'Pindah peran'}</span>
      </button>
    </div>
  )
}
