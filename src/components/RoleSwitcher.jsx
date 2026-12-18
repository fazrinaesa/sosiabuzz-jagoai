import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LayoutGrid, Heart, LayoutDashboard, MonitorPlay, X } from 'lucide-react'
import { useStore } from '../store/StoreContext'

/**
 * Floating role switcher — the one control that makes the three surfaces feel
 * like a single app instead of three disconnected links.
 */
export default function RoleSwitcher() {
  const { creator } = useStore()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  // Disembunyikan di:
  // - overlay (harus bersih untuk OBS)
  // - /kreator (pindah peran sudah ada di menu profil topbar — tombol melayang
  //   di sini akan menutupi konten)
  // - /start dan /masuk (belum ada peran untuk dipindah)
  // - form donasi (ada StickySubmitBar — jangan menutupi tombol bayar)
  if (
    pathname.startsWith('/overlay') ||
    pathname.startsWith('/kreator') ||
    pathname === '/start' ||
    pathname === '/masuk' ||
    /\/support$/.test(pathname)
  ) {
    return null
  }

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
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2 print:hidden sm:bottom-5 sm:right-5">
      {open && (
        <div className="mb-1 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white/95 shadow-lift backdrop-blur-md animate-float-in">
          <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Pindah peran</p>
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
                  className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 transition
                    ${active ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  <Icon className="h-4 w-4" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold">{label}</p>
                    <p className="text-[10px] text-slate-400">{sub}</p>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-slate-700 shadow-soft backdrop-blur-sm transition hover:bg-slate-50 sm:px-3.5 sm:py-2 sm:text-[12px]"
      >
        <LayoutGrid className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        Pindah peran
      </button>
    </div>
  )
}
