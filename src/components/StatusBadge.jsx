const STYLES = {
  pending: { cls: 'bg-slate-100 text-slate-600', label: 'Menunggu bayar' },
  review: { cls: 'bg-amber-100 text-amber-700', label: 'Perlu verifikasi' },
  verified: { cls: 'bg-emerald-100 text-emerald-700', label: 'Terverifikasi' },
  rejected: { cls: 'bg-rose-100 text-rose-700', label: 'Ditolak' },
  expired: { cls: 'bg-slate-100 text-slate-500', label: 'Kedaluwarsa' },
}

export default function StatusBadge({ status, className = '' }) {
  const s = STYLES[status] ?? STYLES.pending
  return (
    <span className={`chip whitespace-nowrap ${s.cls} ${className}`}>
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" />
      {s.label}
    </span>
  )
}

export const STATUS_LABELS = Object.fromEntries(
  Object.entries(STYLES).map(([k, v]) => [k, v.label]),
)
