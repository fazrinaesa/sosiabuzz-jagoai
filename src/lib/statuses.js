export const STATUS_LABELS = {
  pending: 'Menunggu bayar',
  review: 'Perlu verifikasi',
  verified: 'Terverifikasi',
  rejected: 'Ditolak',
  expired: 'Kedaluwarsa',
}

export const STATUS_STYLES = {
  pending: { cls: 'bg-slate-100 text-slate-600', label: STATUS_LABELS.pending },
  review: { cls: 'bg-amber-100 text-amber-700', label: STATUS_LABELS.review },
  verified: { cls: 'bg-emerald-100 text-emerald-700', label: STATUS_LABELS.verified },
  rejected: { cls: 'bg-rose-100 text-rose-700', label: STATUS_LABELS.rejected },
  expired: { cls: 'bg-slate-100 text-slate-500', label: STATUS_LABELS.expired },
}
