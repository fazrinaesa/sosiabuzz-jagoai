/** Aturan validasi form donasi — mengikuti standar SociaBuzz. */

export const MIN_AMOUNT = 10_000 // minimum gateway JagoAI Pay (bawaan)
export const MAX_AMOUNT = 25_000_000
export const MAX_MESSAGE = 250 // SociaBuzz memakai 250
export const MAX_NAME = 40
export const QUICK_AMOUNTS = [10_000, 25_000, 50_000, 100_000, 200_000]

/** Chip saran pesan — dipendekkan agar 2 muat sebaris di layar 375px. */
export const PRESET_MESSAGES = [
  'Semangat live-nya! 🔥',
  'Makasih ilmunya!',
  'Traktir kopi ☕',
  'Request bahas RAG',
]

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/**
 * @returns {{ ok: boolean, errors: Record<string,string> }}
 */
export function validateDonation({ amount, name, email, message, agreed, isAdult, isAnonymous }) {
  const errors = {}

  if (!Number.isFinite(amount) || amount < MIN_AMOUNT) {
    errors.amount = `Nominal minimum Rp${MIN_AMOUNT.toLocaleString('id-ID')}`
  } else if (amount > MAX_AMOUNT) {
    errors.amount = `Nominal maksimum Rp${MAX_AMOUNT.toLocaleString('id-ID')}`
  } else if (!Number.isInteger(amount)) {
    errors.amount = 'Nominal harus bilangan bulat'
  }

  if (!isAnonymous) {
    if (!name.trim()) errors.name = 'Nama wajib diisi'
    else if (name.trim().length > MAX_NAME) errors.name = `Nama maksimal ${MAX_NAME} karakter`
  }

  if (!email.trim()) errors.email = 'Email wajib diisi'
  else if (!EMAIL_RE.test(email.trim())) errors.email = 'Format email tidak valid'

  if (message.length > MAX_MESSAGE) {
    errors.message = `Pesan maksimal ${MAX_MESSAGE} karakter`
  }

  if (!agreed) {
    errors.agreed = 'Kamu harus menyetujui pernyataan sebelum melanjutkan'
  }

  if (!isAdult) {
    errors.isAdult = 'Kamu harus berusia 18 tahun atau lebih'
  }

  return { ok: Object.keys(errors).length === 0, errors }
}
