export const rupiah = (n, { compact = false } = {}) => {
  if (n == null || Number.isNaN(n)) return 'Rp0'
  if (compact && n >= 1_000_000) return `Rp${(n / 1_000_000).toFixed(1).replace('.0', '')}jt`
  if (compact && n >= 1_000) return `Rp${Math.round(n / 1_000)}rb`
  return 'Rp' + Number(n).toLocaleString('id-ID')
}

export const numberID = (n) => Number(n).toLocaleString('id-ID')

export const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || '?'

export const timeAgo = (iso) => {
  const diff = Date.now() - new Date(iso).getTime()
  const s = Math.floor(diff / 1000)
  if (s < 45) return 'baru saja'
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} menit lalu`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} jam lalu`
  const d = Math.floor(h / 24)
  if (d < 30) return `${d} hari lalu`
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

export const clockTime = (iso) =>
  new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })

export const dateTime = (iso) =>
  new Date(iso).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

export const relativeUntil = (iso) => {
  const diff = new Date(iso).getTime() - Date.now()
  if (diff <= 0) return 'kedaluwarsa'
  const m = Math.floor(diff / 60000)
  const s = Math.floor((diff % 60000) / 1000)
  return `${m}:${String(s).padStart(2, '0')}`
}

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

export const uid = (prefix = 'don') =>
  `${prefix}_${Math.random().toString(36).slice(2, 10)}`

/* ---------------------------------------------------------------- */
/* Keuangan                                                          */
/* ---------------------------------------------------------------- */

/** Biaya layanan platform. Nominal dukungan adalah integer rupiah. */
export const serviceFee = (amount, rate) => Math.round(amount * rate)

/** Yang benar-benar diterima kreator setelah biaya layanan. */
export const netAmount = (amount, rate) => amount - serviceFee(amount, rate)

export const percent = (part, whole) =>
  !whole ? 0 : Math.round((part / whole) * 1000) / 10

/* ---------------------------------------------------------------- */
/* Filter kata                                                       */
/* ---------------------------------------------------------------- */

/**
 * Sensor kata terlarang. Normalisasi dipakai agar "Anjing", "a.njing", dan
 * "anj1ng" tetap tertangkap — kreator tidak bisa mengandalkan pencocokan
 * persis (PRD F-12).
 */
export const maskBannedWords = (text = '', words = []) => {
  if (!text || !words.length) return text
  const pattern = words
    .filter(Boolean)
    .map((w) => w.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .filter(Boolean)
    .join('|')
  if (!pattern) return text
  return text.replace(new RegExp(`(${pattern})`, 'gi'), (m) => '*'.repeat(m.length))
}

