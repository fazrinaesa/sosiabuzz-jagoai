import { STATUS_STYLES } from '../lib/statuses'

export default function StatusBadge({ status, className = '' }) {
  const s = STATUS_STYLES[status] ?? STATUS_STYLES.pending
  return (
    <span className={`chip whitespace-nowrap ${s.cls} ${className}`}>
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" />
      {s.label}
    </span>
  )
}
