import { initials } from '../lib/format'

const SIZES = {
  xs: 'h-7 w-7 text-[10px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
  '2xl': 'h-24 w-24 text-2xl',
}

const PALETTE = [
  'from-jago-400 to-jago-600',
  'from-sawer-300 to-sawer-500',
  'from-emerald-400 to-emerald-600',
  'from-rose-400 to-rose-600',
  'from-violet-400 to-violet-600',
  'from-cyan-400 to-cyan-600',
]

function hashIndex(str, len) {
  let h = 0
  for (let i = 0; i < str.length; i += 1) h = (h * 31 + str.charCodeAt(i)) % 9973
  return h % len
}

export default function Avatar({ name = '', size = 'md', emoji, src, ring = false, className = '' }) {
  const gradient = PALETTE[hashIndex(name || 'x', PALETTE.length)]

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden
        rounded-full bg-gradient-to-br ${gradient} font-extrabold text-white
        ${SIZES[size]} ${ring ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-100' : ''} ${className}`}
      title={name}
    >
      {src ? (
        <img src={src} alt={name} className="h-full w-full object-cover" />
      ) : emoji ? (
        <span className="leading-none">{emoji}</span>
      ) : (
        initials(name)
      )}
    </div>
  )
}
