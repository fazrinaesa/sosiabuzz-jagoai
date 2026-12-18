/**
 * Lapisan komunikasi pembayaran.
 *
 * PENTING: file ini TIDAK PERNAH memanggil pay.jagoai.dev secara langsung.
 * API key (jgp_...) hanya boleh hidup di server. Frontend memanggil backend
 * kita sendiri, lalu backend yang meneruskan ke JagoAI Pay.
 *
 * Alur:
 *   Browser  →  POST {API}/donations  →  Backend  →  POST pay.jagoai.dev/charges
 *   Browser  ←  { payId, checkoutUrl } ←  Backend  ←  { payId, checkoutUrl }
 *
 * Kalau VITE_API_BASE_URL belum diisi, modul ini jatuh ke mode demo supaya
 * alur UI tetap bisa dicoba tanpa backend. Mode demo selalu ditandai jelas.
 */

const API = import.meta.env.VITE_API_BASE_URL ?? ''

export const isDemoMode = !API

/* ------------------------------------------------------------------ */
/* Tipe status — samakan dengan status JagoAI Pay                       */
/* ------------------------------------------------------------------ */

export const STATUS = {
  PENDING: 'PENDING',
  REVIEW: 'REVIEW',
  PAID: 'PAID',
  REJECTED: 'REJECTED',
  EXPIRED: 'EXPIRED',
  FAILED: 'FAILED',
}

/** Status akhir — polling boleh berhenti. */
export const isFinalStatus = (s) =>
  s === STATUS.PAID || s === STATUS.EXPIRED || s === STATUS.FAILED || s === STATUS.REJECTED

/**
 * Gateway pernah menandai tagihan FAILED padahal masa bayarnya belum habis —
 * status dicocokkan terlalu dini (sekitar detik ke-60), sementara QR Duitku
 * masih berlaku sampai `expiresAt`. Jangan tampilkan "pembayaran gagal" ke
 * penonton selama QR-nya masih bisa discan dan uangnya masih bisa masuk.
 */
export const isPrematureFail = (c) =>
  c?.status === STATUS.FAILED &&
  Boolean(c.expiresAt) &&
  new Date(c.expiresAt).getTime() > Date.now()

/* ------------------------------------------------------------------ */
/* Error yang bisa ditampilkan ke penonton                             */
/* ------------------------------------------------------------------ */

export class PaymentError extends Error {
  constructor(code, message, { retryable = true, fallback = false } = {}) {
    super(message)
    this.name = 'PaymentError'
    this.code = code
    this.retryable = retryable
    /** true = QRIS mati, tawarkan transfer manual. */
    this.fallback = fallback
  }
}

const FRIENDLY = {
  gateway_off: 'Pembayaran QRIS sedang tidak tersedia. Kamu bisa pakai transfer manual.',
  gateway_down: 'Layanan pembayaran sedang gangguan. Kamu bisa pakai transfer manual.',
  channel_unavailable: 'Metode pembayaran tidak tersedia untuk kreator ini.',
  validation: 'Data donasi belum lengkap atau tidak valid.',
  unauthorized: 'Konfigurasi pembayaran bermasalah. Hubungi kreator.',
  network: 'Koneksi terputus. Periksa internetmu lalu coba lagi.',
  not_found: 'Data pembayaran tidak ditemukan.',
}

/** Kode error yang berarti: QRIS mati, tapi transfer manual masih bisa. */
export const FALLBACK_CODES = new Set(['gateway_off', 'gateway_down', 'channel_unavailable'])

export const isFallbackCode = (code) => FALLBACK_CODES.has(code)

/* ------------------------------------------------------------------ */
/* Buat tagihan                                                        */
/* ------------------------------------------------------------------ */

/**
 * @param {object} p
 * @param {string} p.orderId   ID donasi unik (dipakai sebagai appOrderId → idempoten)
 * @param {number} p.amount    Nominal rupiah (bilangan bulat)
 * @param {string} p.name      Nama pendukung (atau "Anonim")
 * @param {string} p.email     Email pendukung
 * @param {string} p.message   Pesan dukungan
 * @param {boolean} p.isAnonymous
 * @param {string} p.creatorHandle
 * @returns {Promise<{payId:string, checkoutUrl:string, expiresAt:string, demo?:boolean}>}
 */
export async function createCharge(p) {
  if (isDemoMode) return demoCharge(p)

  let res
  try {
    res = await fetch(`${API}/donations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p),
    })
  } catch {
    throw new PaymentError('network', FRIENDLY.network)
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    const code = body?.error?.code ?? body?.code ?? 'validation'
    throw new PaymentError(code, FRIENDLY[code] ?? FRIENDLY.validation, {
      retryable: code !== 'unauthorized',
      // Ditandai supaya UI tahu harus menawarkan transfer manual.
      fallback: isFallbackCode(code),
    })
  }

  return res.json()
}

/**
 * Buat tagihan transfer manual — jalur cadangan saat QRIS mati.
 * Nominalnya sudah termasuk kode unik 3 digit dari backend.
 */
export async function createManualCharge(p) {
  if (isDemoMode) return demoCharge(p)

  let res
  try {
    res = await fetch(`${API}/donations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...p, channel: 'manual' }),
    })
  } catch {
    throw new PaymentError('network', FRIENDLY.network)
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    const code = body?.error?.code ?? 'validation'
    throw new PaymentError(code, FRIENDLY[code] ?? FRIENDLY.validation)
  }

  return res.json()
}

/**
 * Unggah media donatur (foto/GIF/video) untuk alert live.
 *
 * Diarahkan ke backend pembayaran Node (VITE_API_BASE_URL), bukan backend
 * console kreator — halaman donasi tidak butuh sesi login, dan backend Node
 * yang selalu hidup saat alur donasi dipakai.
 *
 * @param {File} file
 * @returns {Promise<{url:string, mime:string}>}
 */
export async function uploadDonorMedia(file) {
  if (isDemoMode) {
    // Mode demo: pakai object URL lokal supaya pratinjau tetap jalan.
    return { url: URL.createObjectURL(file), mime: file.type }
  }

  const fd = new FormData()
  fd.append('file', file)

  let res
  try {
    // Jangan set Content-Type — browser yang menambahkan boundary multipart.
    res = await fetch(`${API}/uploads/media`, { method: 'POST', body: fd })
  } catch {
    throw new PaymentError('network', FRIENDLY.network)
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    const message = body?.error?.message
    throw new PaymentError(
      body?.error?.code ?? 'validation',
      message || 'Gagal mengunggah media. Coba lagi.',
      { retryable: false },
    )
  }

  const body = await res.json()
  return body.data ?? body
}

/** Penonton mengaku sudah transfer → status jadi REVIEW untuk moderator. */
export async function submitTransferProof(payId) {
  if (isDemoMode) return { payId, status: STATUS.REVIEW }

  let res
  try {
    res = await fetch(`${API}/donations/${encodeURIComponent(payId)}/proof`, {
      method: 'POST',
    })
  } catch {
    throw new PaymentError('network', FRIENDLY.network)
  }

  if (!res.ok) throw new PaymentError('not_found', FRIENDLY.not_found, { retryable: false })
  return res.json()
}

/* ------------------------------------------------------------------ */
/* Cek status                                                          */
/* ------------------------------------------------------------------ */

export async function getChargeStatus(payId) {
  if (isDemoMode) return demoStatus(payId)

  let res
  try {
    res = await fetch(`${API}/donations/${encodeURIComponent(payId)}`)
  } catch {
    throw new PaymentError('network', FRIENDLY.network)
  }

  if (!res.ok) throw new PaymentError('not_found', FRIENDLY.not_found, { retryable: false })
  return res.json()
}

/* ------------------------------------------------------------------ */
/* Mode demo — hanya aktif kalau backend belum disambungkan            */
/* ------------------------------------------------------------------ */

function demoCharge({ orderId, amount }) {
  // Jeda kecil supaya indikator loading terlihat wajar.
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        demo: true,
        payId: `demo_${orderId}`,
        // Di mode demo tidak ada halaman bayar nyata; UI akan menjelaskan ini.
        checkoutUrl: null,
        amount,
        expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
      })
    }, 700)
  })
}

/**
 * Simulasi progres status supaya jalur polling benar-benar teruji:
 * PENDING (2x) → PAID. Tanpa ini halaman hasil selalu melompat ke "berhasil"
 * dan keadaan menunggu tidak pernah terlihat.
 */
const demoPolls = new Map()

function demoStatus(payId) {
  const n = (demoPolls.get(payId) ?? 0) + 1
  demoPolls.set(payId, n)
  return Promise.resolve({
    status: n >= 2 ? STATUS.PAID : STATUS.PENDING,
    demo: true,
  })
}
