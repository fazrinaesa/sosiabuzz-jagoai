/**
 * Tema halaman publik (sisi pemberi donasi).
 *
 * Satu sumber untuk TribePage (halaman asli) dan PagePreview (preview di
 * console kreator), supaya yang dilihat kreator di preview benar-benar sama
 * dengan yang dilihat pendukung.
 */

export const PAGE_THEMES = {
  jago: {
    accent: 'bg-jago-600',
    accentText: 'text-jago-700',
    ring: 'border-jago-200',
    soft: 'bg-jago-50',
    dot: 'text-jago-500',
  },
  sawer: {
    accent: 'bg-sawer-500',
    accentText: 'text-sawer-600',
    ring: 'border-sawer-200',
    soft: 'bg-sawer-50',
    dot: 'text-sawer-500',
  },
  emerald: {
    accent: 'bg-emerald-600',
    accentText: 'text-emerald-700',
    ring: 'border-emerald-200',
    soft: 'bg-emerald-50',
    dot: 'text-emerald-500',
  },
  rose: {
    accent: 'bg-rose-600',
    accentText: 'text-rose-700',
    ring: 'border-rose-200',
    soft: 'bg-rose-50',
    dot: 'text-rose-500',
  },
  slate: {
    accent: 'bg-slate-900',
    accentText: 'text-slate-700',
    ring: 'border-slate-200',
    soft: 'bg-slate-50',
    dot: 'text-slate-500',
  },
}

export const COVER_PRESETS = {
  jago: 'from-jago-700 via-jago-600 to-jago-400',
  sunset: 'from-orange-600 via-rose-500 to-amber-300',
  mint: 'from-emerald-700 via-teal-500 to-cyan-300',
  midnight: 'from-slate-900 via-indigo-800 to-violet-600',
  plain: 'from-slate-200 via-slate-100 to-white',
}
