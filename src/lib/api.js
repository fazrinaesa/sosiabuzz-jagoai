/**
 * Lapisan komunikasi ke backend JagoBuzz.
 *
 * Prinsip:
 * - Access token disimpan di memori + localStorage (refresh token juga), karena
 *   ini SPA tanpa cookie httpOnly. Untuk produksi, pindahkan ke cookie httpOnly.
 * - Semua error backend berformat { error: { code, message } } — diterjemahkan
 *   jadi ApiError agar pemanggil bisa membedakan jenis kegagalan.
 * - Bila VITE_API_URL kosong, seluruh modul ini tidak dipakai (mode demo lokal).
 */

const BASE = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8099/api/v1').replace(/\/$/, '')
const UPLOAD_BASE = (import.meta.env.VITE_UPLOAD_URL || (import.meta.env.DEV ? import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000' : '')).replace(/\/$/, '')

const ACCESS_KEY = 'jagobuzz:access'
const REFRESH_KEY = 'jagobuzz:refresh'

export class ApiError extends Error {
  constructor(code, message, status) {
    super(message || code)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

/* ------------------------------------------------------------------ */
/* Token storage                                                       */
/* ------------------------------------------------------------------ */

let accessToken = localStorage.getItem(ACCESS_KEY)
let refreshToken = localStorage.getItem(REFRESH_KEY)

export const tokens = {
  get access() {
    return accessToken
  },
  set(access, refresh) {
    accessToken = access
    refreshToken = refresh
    if (access) localStorage.setItem(ACCESS_KEY, access)
    else localStorage.removeItem(ACCESS_KEY)
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
    else localStorage.removeItem(REFRESH_KEY)
  },
  clear() {
    this.set(null, null)
  },
  get hasSession() {
    return Boolean(accessToken)
  },
}

/* ------------------------------------------------------------------ */
/* Core fetch                                                          */
/* ------------------------------------------------------------------ */

let refreshing = null

async function refreshSession() {
  if (!refreshToken) throw new ApiError('UNAUTHORIZED', 'Sesi berakhir', 401)

  // Cegah beberapa request memperbarui token bersamaan.
  if (!refreshing) {
    refreshing = fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })
      .then(async (res) => {
        if (!res.ok) throw new ApiError('UNAUTHORIZED', 'Sesi berakhir', 401)
        const { data } = await res.json()
        tokens.set(data.access_token, data.refresh_token)
        return data.access_token
      })
      .finally(() => {
        refreshing = null
      })
  }
  return refreshing
}

async function request(path, { method = 'GET', body, auth = true, retry = true, headers } = {}) {
  const finalHeaders = { ...(headers || {}) }
  if (body !== undefined) finalHeaders['Content-Type'] = 'application/json'
  if (auth && accessToken) finalHeaders.Authorization = `Bearer ${accessToken}`

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: finalHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  if (res.status === 401 && auth && retry) {
    try {
      await refreshSession()
    } catch {
      tokens.clear()
      throw new ApiError('UNAUTHORIZED', 'Sesi berakhir, silakan masuk lagi', 401)
    }
    return request(path, { method, body, auth, retry: false, headers })
  }

  if (res.status === 204) return null

  const text = await res.text()
  const payload = text ? JSON.parse(text) : null

  if (!res.ok) {
    const err = payload?.error || {}
    throw new ApiError(err.code || 'REQUEST_FAILED', err.message, res.status)
  }

  return payload
}

/**
 * Unggah file multipart (gambar). Tidak memakai `request` karena body-nya
 * FormData — jangan set Content-Type, biarkan browser menambahkan boundary.
 */
async function upload(path, formData, { retry = true, base = BASE } = {}) {
  const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : {}
  let res
  try {
    res = await fetch(`${base}${path}`, { method: 'POST', headers, body: formData })
  } catch {
    throw new ApiError('NETWORK_ERROR', 'Backend unggahan tidak dapat dihubungi', 0)
  }

  if (res.status === 401 && retry) {
    try {
      await refreshSession()
    } catch {
      tokens.clear()
      throw new ApiError('UNAUTHORIZED', 'Sesi berakhir, silakan masuk lagi', 401)
    }
    return upload(path, formData, { retry: false, base })
  }

  const text = await res.text()
  let payload = null
  try { payload = text ? JSON.parse(text) : null } catch { /* proxy may return HTML */ }
  if (!res.ok) {
    const err = payload?.error || {}
    const message = err.message || (res.status === 404
      ? 'Endpoint unggahan belum tersedia. Jalankan ulang backend terbaru.'
      : res.status === 403 ? 'Sesi tidak diizinkan mengunggah. Masuk kembali.' : 'Gagal mengunggah media.')
    throw new ApiError(err.code || 'UPLOAD_FAILED', message, res.status)
  }
  return payload
}

/* ------------------------------------------------------------------ */
/* Endpoints                                                           */
/* ------------------------------------------------------------------ */

export const api = {
  baseUrl: BASE,

  health: () => request('/../health', { auth: false }),

  // --- auth
  register: (body) => request('/auth/register', { method: 'POST', body, auth: false }),
  login: async (email, password) => {
    const { data } = await request('/auth/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
    })
    tokens.set(data.access_token, data.refresh_token)
    return data
  },
  logout: async () => {
    const token = refreshToken
    tokens.clear()
    if (token) {
      await request('/auth/logout', {
        method: 'POST',
        body: { refresh_token: token },
        auth: false,
      }).catch(() => {})
    }
  },
  verifyEmail: () => request('/auth/verify-email', { method: 'POST' }),
  sessions: () => request('/auth/sessions'),

  // --- Google OAuth
  googleConfig: () => request('/auth/google/config', { auth: false }),
  googleLogin: async (code) => {
    const { data } = await request('/auth/google', {
      method: 'POST',
      body: { code },
      auth: false,
    })
    tokens.set(data.access_token, data.refresh_token)
    return data
  },

  // --- creator
  me: () => request('/creators/me'),
  updateMe: (body) => request('/creators/me', { method: 'PATCH', body }),
  updateSettings: (body) => request('/creators/me/settings', { method: 'PATCH', body }),
  publicPage: (handle) => request(`/public/${handle}`, { auth: false }),

  // --- donations
  createDonation: (body, idempotencyKey) =>
    request('/donations', {
      method: 'POST',
      body,
      auth: false,
      headers: idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : undefined,
    }),
  donationStatus: (id) => request(`/donations/${id}/status`, { auth: false }),
  donations: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== ''),
    ).toString()
    return request(`/donations${qs ? `?${qs}` : ''}`)
  },
  toggleMessage: (id, visible) =>
    request(`/donations/${id}/message`, {
      method: 'PATCH',
      body: { message_visible: visible },
    }),
  replyMessage: (id, reply) =>
    request(`/donations/${id}/reply`, { method: 'POST', body: { reply } }),
  reviewDonation: (id, decision, note) =>
    request(`/donations/${id}/review`, { method: 'POST', body: { decision, note } }),

  // --- supporters / analytics / goals
  supporters: (sort = 'total') => request(`/supporters?sort=${sort}`),
  blockSupporter: (name) => request('/supporters/block', { method: 'POST', body: { name } }),
  unblockSupporter: (name) =>
    request(`/supporters/block?name=${encodeURIComponent(name)}`, { method: 'DELETE' }),
  analytics: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== ''),
    ).toString()
    return request(`/analytics/summary${qs ? `?${qs}` : ''}`)
  },
  goals: () => request('/goals'),
  createGoal: (body) => request('/goals', { method: 'POST', body }),
  updateGoal: (body) => request('/goals', { method: 'PATCH', body }),

  // --- balance
  balance: () => request('/balance'),
  payoutAccounts: () => request('/payout-accounts'),
  addPayoutAccount: (body) => request('/payout-accounts', { method: 'POST', body }),
  payouts: () => request('/payouts'),
  createPayout: (body) => request('/payouts', { method: 'POST', body }),

  // --- overlay
  overlayTokens: () => request('/overlay-tokens'),
  rotateOverlayToken: (kind) => request(`/overlay-tokens/${kind}/rotate`, { method: 'POST' }),

  // --- unggah gambar (cover | avatar | item)
  uploadImage: (file, kind = 'cover') => {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('kind', kind)
    return UPLOAD_BASE
      ? upload('/api/v1/uploads/image', fd, { base: UPLOAD_BASE })
      : upload('/uploads/image', fd)
  },
  uploadMedia: (file) => {
    const fd = new FormData()
    fd.append('file', file)
    return UPLOAD_BASE
      ? upload('/api/v1/uploads/media', fd, { base: UPLOAD_BASE })
      : upload('/uploads/media', fd)
  },
  handleAvailable: (handle) => request(`/creators/handle-available/${encodeURIComponent(handle)}`),
  publicOverlaySettings: (handle) => request(`/public/${encodeURIComponent(handle)}/overlay-settings`, { auth: false }),
}
