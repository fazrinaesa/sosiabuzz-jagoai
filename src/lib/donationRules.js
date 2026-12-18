/** Aturan validasi form donasi — mengikuti standar SociaBuzz. */

export const MIN_AMOUNT = 10_000 // minimum gateway JagoAI Pay (bawaan)
export const MAX_AMOUNT = 25_000_000
export const MAX_MESSAGE = 250 // SociaBuzz memakai 250
export const MAX_NAME = 40
export const MAX_GREETING = 30
export const QUICK_AMOUNTS = [10_000, 25_000, 50_000, 100_000, 200_000]

/** Chip saran pesan — dipendekkan agar 2 muat sebaris di layar 375px. */
export const PRESET_MESSAGES = [
  'Semangat live-nya! 🔥',
  'Makasih ilmunya!',
  'Traktir kopi ☕',
  'Request bahas RAG',
]

/**
 * Sapaan singkat untuk template alert ({greeting}). Satu ketukan, jadi
 * donatur tidak perlu mengetik — dan admin punya nilai yang konsisten.
 */
export const GREETINGS = ['Semangat!', 'Keren!', 'Mantap!', 'Auto juara!', 'Lanjut terus!']

/** Paket "Traktir Kopi" — satu item, jumlah bisa diubah donatur. */
export const COFFEE_ITEM = {
  label: 'Traktir Kopi',
  name: 'Kopi Susu',
  unitPrice: 25_000,
  qty: 1,
  maxQty: 20,
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/**
 * @returns {{ ok: boolean, errors: Record<string,string> }}
 */
export function validateDonation({ amount, name, email, message, agreed, isAdult, anonymous, greeting }) {
  const errors = {}

  if (!Number.isFinite(amount) || amount < MIN_AMOUNT) {
    errors.amount = `Nominal minimum Rp${MIN_AMOUNT.toLocaleString('id-ID')}`
  } else if (amount > MAX_AMOUNT) {
    errors.amount = `Nominal maksimum Rp${MAX_AMOUNT.toLocaleString('id-ID')}`
  } else if (!Number.isInteger(amount)) {
    errors.amount = 'Nominal harus bilangan bulat'
  }

  // Anonim → nama tidak dipakai, jangan minta diisi.
  if (!anonymous) {
    if (!name.trim()) errors.name = 'Nama wajib diisi'
    else if (name.trim().length > MAX_NAME) errors.name = `Nama maksimal ${MAX_NAME} karakter`
  }

  if (!email.trim()) errors.email = 'Email wajib diisi'
  else if (!EMAIL_RE.test(email.trim())) errors.email = 'Format email tidak valid'

  if (message.length > MAX_MESSAGE) {
    errors.message = `Pesan maksimal ${MAX_MESSAGE} karakter`
  }

  if ((greeting ?? '').length > MAX_GREETING) {
    errors.greeting = `Sapaan maksimal ${MAX_GREETING} karakter`
  }

  if (!agreed) {
    errors.agreed = 'Kamu harus menyetujui pernyataan sebelum melanjutkan'
  }

  if (!isAdult) {
    errors.isAdult = 'Kamu harus berusia 18 tahun atau lebih'
  }

  return { ok: Object.keys(errors).length === 0, errors }
}
