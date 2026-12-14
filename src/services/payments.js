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

/* ------------------------------------------------------------------ */
/* Error yang bisa ditampilkan ke penonton                             */
/* ------------------------------------------------------------------ */

export class PaymentError extends Error {
  constructor(code, message, { retryable = true } = {}) {
    super(message)
    this.name = 'PaymentError'
    this.code = code
    this.retryable = retryable
  }
}

const FRIENDLY = {
  gateway_off: 'Pembayaran sedang tidak tersedia. Coba lagi beberapa saat lagi.',
  gateway_down: 'Layanan pembayaran sedang gangguan. Coba lagi sebentar.',
  channel_unavailable: 'Metode pembayaran tidak tersedia untuk kreator ini.',
  validation: 'Data donasi belum lengkap atau tidak valid.',
  unauthorized: 'Konfigurasi pembayaran bermasalah. Hubungi kreator.',
  network: 'Koneksi terputus. Periksa internetmu lalu coba lagi.',
  not_found: 'Data pembayaran tidak ditemukan.',
}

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
    })
  }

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
