/**
 * Backend mock SosiaBuzz — untuk membuka blocker QR asli.
 *
 * Dua mode, dipilih otomatis:
 *
 *   LIVE  — kalau JAGOAI_PAY_KEY ada di .env. Backend meneruskan ke
 *           pay.jagoai.dev dan mengembalikan checkoutUrl asli.
 *   MOCK  — kalau tidak ada key. Backend membuat halaman QRIS lokal supaya
 *           alur UI bisa diuji penuh tanpa menyentuh uang.
 *
 * Jalankan: npm run mock
 */

import { createServer } from 'node:http'
import { randomBytes, createHmac, timingSafeEqual } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const ROOT = dirname(fileURLToPath(import.meta.url))
/** Berkas media donatur disimpan di sini dan disajikan lewat /uploads. */
const UPLOAD_DIR = join(ROOT, 'uploads')
const PORT = Number(process.env.MOCK_PORT ?? 4000)
const JAGOAI_PAY_URL = process.env.JAGOAI_PAY_URL ?? 'https://pay.jagoai.dev'
const JAGOAI_PAY_KEY = process.env.JAGOAI_PAY_KEY ?? ''
const LIVE = Boolean(JAGOAI_PAY_KEY)
const WEBHOOK_SECRET = process.env.JAGOAI_PAY_WEBHOOK_SECRET ?? ''
/** Masa bayar tagihan (detik). QRIS/e-wallet maks 1 jam, VA maks 24 jam. */
const PAY_EXPIRY_SECONDS = Number(process.env.PAY_EXPIRY_SECONDS ?? 900)

/** @type {Map<string, {payId:string, orderId:string, amount:number, status:string, createdAt:number, expiresAt:number, meta:object, demo:boolean}>} */
const charges = new Map()

const now = () => Date.now()
const id = (prefix) => `${prefix}_${randomBytes(6).toString('hex')}`

/* ------------------------------------------------------------------ */
/* Util                                                                */
/* ------------------------------------------------------------------ */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

const json = (res, code, body) => {
  res.writeHead(code, { ...CORS, 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body))
}

const fail = (res, code, errorCode, message) =>
  json(res, code, { error: { code: errorCode, message } })

/** Mengembalikan { raw, data }. HMAC wajib dihitung dari `raw` mentah. */
const readBody = (req) =>
  new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (c) => {
      raw += c
      if (raw.length > 1_000_000) req.destroy()
    })
    req.on('end', () => {
      try {
        resolve({ raw, data: raw ? JSON.parse(raw) : {} })
      } catch {
        reject(new Error('invalid_json'))
      }
    })
    req.on('error', reject)
  })

const isExpired = (c) => now() > c.expiresAt

/* ------------------------------------------------------------------ */
/* Unggah media donatur — foto/GIF/video untuk alert live              */
/* ------------------------------------------------------------------ */

/**
 * Baca body sebagai Buffer mentah. `readBody` di atas mengasumsikan JSON,
 * jadi tidak bisa dipakai untuk multipart.
 */
const readRaw = (req, limit) =>
  new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (c) => {
      size += c.length
      if (size > limit) {
        req.destroy()
        reject(new Error('too_large'))
        return
      }
      chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })

/** Parser multipart/form-data minimal — cukup untuk satu field file. */
function parseMultipart(buf, contentType) {
  const m = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || '')
  if (!m) return null
  const boundary = Buffer.from('--' + (m[1] || m[2]).trim())
  const parts = []
  let idx = buf.indexOf(boundary)

  while (idx !== -1) {
    const start = idx + boundary.length
    const next = buf.indexOf(boundary, start)
    if (next === -1) break

    let chunk = buf.subarray(start, next)
    if (chunk[0] === 13 && chunk[1] === 10) chunk = chunk.subarray(2)
    if (chunk.length >= 2 && chunk[chunk.length - 2] === 13 && chunk[chunk.length - 1] === 10) {
      chunk = chunk.subarray(0, chunk.length - 2)
    }

    const sep = chunk.indexOf('\r\n\r\n')
    if (sep !== -1) {
      const head = chunk.subarray(0, sep).toString('utf8')
      const type = /content-type:\s*([^\r\n]+)/i.exec(head)
      parts.push({
        name: /name="([^"]+)"/i.exec(head)?.[1],
        filename: /filename="([^"]*)"/i.exec(head)?.[1],
        type: type?.[1]?.trim().toLowerCase(),
        body: chunk.subarray(sep + 4),
      })
    }
    idx = next
  }
  return parts
}

/** Jenis media yang diterima + pemeriksaan magic bytes (bukan ekstensi). */
const MEDIA_RULES = {
  'image/jpeg': { ext: 'jpg', ok: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  'image/png': { ext: 'png', ok: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  'image/gif': { ext: 'gif', ok: (b) => ['GIF87a', 'GIF89a'].includes(b.subarray(0, 6).toString('latin1')) },
  'video/mp4': { ext: 'mp4', ok: (b) => b.subarray(4, 8).toString('latin1') === 'ftyp' },
  'video/webm': { ext: 'webm', ok: (b) => b.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])) },
}
const MAX_MEDIA_BYTES = 20 * 1024 * 1024

async function uploadMedia(req, res) {
  let raw
  try {
    raw = await readRaw(req, MAX_MEDIA_BYTES + 4096)
  } catch (e) {
    if (e.message === 'too_large') return fail(res, 413, 'too_large', 'Media terlalu besar untuk diproses')
    throw e
  }

  const parts = parseMultipart(raw, req.headers['content-type'])
  const file = parts?.find((p) => p.filename)
  if (!file || !file.body?.length) return fail(res, 400, 'validation', 'File media wajib diisi')

  const rule = MEDIA_RULES[file.type]
  if (!rule || !rule.ok(file.body)) {
    return fail(res, 400, 'validation', 'Gunakan JPG, PNG, GIF, MP4, atau WebM')
  }

  await mkdir(UPLOAD_DIR, { recursive: true })
  const name = `donor-${randomBytes(16).toString('hex')}.${rule.ext}`
  await writeFile(join(UPLOAD_DIR, name), file.body)

  const base = `http://localhost:${PORT}`
  return json(res, 201, { data: { url: `${base}/uploads/${name}`, mime: file.type } })
}

async function serveUpload(res, name) {
  if (!/^[a-z0-9-]+\.(jpg|png|gif|mp4|webm)$/i.test(name)) {
    return fail(res, 404, 'not_found', 'Berkas tidak ditemukan')
  }
  try {
    const buf = await readFile(join(UPLOAD_DIR, name))
    const ext = name.split('.').pop().toLowerCase()
    const type = Object.entries(MEDIA_RULES).find(([, r]) => r.ext === ext)?.[0] ?? 'application/octet-stream'
    res.writeHead(200, { 'Access-Control-Allow-Origin': '*', 'Content-Type': type, 'Content-Length': buf.length })
    res.end(buf)
  } catch {
    fail(res, 404, 'not_found', 'Berkas tidak ditemukan')
  }
}

/* ------------------------------------------------------------------ */
/* Transfer manual — jalur cadangan                                    */
/* ------------------------------------------------------------------ */

/**
 * Kode unik 3 digit ditempel ke nominal supaya moderator bisa mencocokkan
 * mutasi masuk dengan donasi tertentu tanpa menebak. Tanpa ini, dua orang
 * yang sama-sama transfer Rp10.000 tidak bisa dibedakan.
 */
function uniqueCode() {
  const used = new Set(
    [...charges.values()].filter((c) => c.manualCode).map((c) => c.manualCode),
  )
  for (let i = 0; i < 200; i += 1) {
    const n = String(Math.floor(Math.random() * 900) + 100)
    if (!used.has(n)) return n
  }
  return String(Math.floor(Math.random() * 900) + 100)
}

function makeManualCharge({ orderId, amount, meta, returnUrl, creatorHandle }) {
  const payId = id('man')
  const code = uniqueCode()
  return {
    payId,
    orderId,
    amount,
    // Nominal yang benar-benar harus ditransfer: 10.000 → 10.037
    payableAmount: amount + Number(code),
    manualCode: code,
    channel: 'manual',
    status: 'PENDING',
    createdAt: now(),
    // Transfer manual butuh waktu — beri 24 jam, bukan 15 menit.
    expiresAt: now() + 24 * 60 * 60_000,
    creatorHandle,
    meta,
    checkoutUrl: `http://localhost:${PORT}/pay/${payId}`,
    returnUrl: (returnUrl ?? '').replace('PAYID', payId),
    demo: true,
  }
}

/* ------------------------------------------------------------------ */
/* Data donatur untuk template alert                                   */
/* ------------------------------------------------------------------ */

const MAX_GREETING = 30
const MAX_ITEM = 40

/**
 * Nomor urut donasi hari ini. Dipakai template alert {rank} — "donatur ke-5".
 *
 * Dihitung saat tagihan dibuat dan tidak dihitung ulang, supaya angkanya
 * stabil. Tagihan yang gagal/kedaluwarsa dilewati agar rank tidak bolong.
 */
function donorRank() {
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)
  let n = 0
  for (const c of charges.values()) {
    if (c.createdAt >= startOfDay.getTime() && c.status !== 'FAILED' && c.status !== 'EXPIRED') {
      n += 1
    }
  }
  return n + 1
}

const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/**
 * Bentuk meta donasi. Variabel template alert: {name} {amount} {message}
 * {creator} {rank} {greeting}, plus {item} {qty} {unitPrice} {total} untuk
 * jalur "Traktir Kopi".
 */
function buildMeta(body, rank, amount) {
  const { name, email, message, isAnonymous, hideEmail, creatorHandle, greeting, mediaUrl, mediaType } = body
  const item = body.item && typeof body.item === 'object' ? body.item : null

  return {
    name,
    email,
    message: clean(message, 250),
    isAnonymous: Boolean(isAnonymous),
    hideEmail: Boolean(hideEmail),
    creatorHandle: clean(creatorHandle, 40),
    greeting: clean(greeting, MAX_GREETING),
    rank,
    amount,
    // Media alert dari halaman donasi (diunggah ke backend API teman).
    mediaUrl: typeof mediaUrl === 'string' ? mediaUrl : null,
    mediaType: typeof mediaType === 'string' ? mediaType : null,
    ...(item
      ? {
          item: {
            label: clean(item.label, MAX_ITEM),
            name: clean(item.name, MAX_ITEM),
            unitPrice: Number(item.unitPrice) || 0,
            qty: Number(item.qty) || 1,
          },
        }
      : {}),
  }
}

/* ------------------------------------------------------------------ */
/* POST /donations                                                     */
/* ------------------------------------------------------------------ */

async function createDonation(req, res) {
  const { data: body } = await readBody(req)
  const { orderId, amount, name, email, message, creatorHandle, returnUrl, channel, mediaUrl, mediaType } = body ?? {}

  if (!orderId || typeof orderId !== 'string') {
    return fail(res, 400, 'validation', 'orderId wajib diisi')
  }
  if (!Number.isInteger(amount) || amount < 10_000) {
    return fail(res, 400, 'validation', 'amount harus bilangan bulat minimal 10000')
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return fail(res, 400, 'validation', 'email tidak valid')
  }
  if (mediaUrl && (typeof mediaUrl !== 'string' || mediaUrl.length > 2048 || !/^https?:\/\//.test(mediaUrl))) {
    return fail(res, 400, 'validation', 'URL media tidak valid')
  }
  if (mediaType && !['image/jpeg', 'image/png', 'image/gif', 'video/mp4', 'video/webm'].includes(mediaType)) {
    return fail(res, 400, 'validation', 'Jenis media tidak valid')
  }

  // Idempoten: orderId sama → tagihan sama
  for (const c of charges.values()) {
    if (c.orderId === orderId) {
      return json(res, 200, publicCharge(c))
    }
  }

  const meta = buildMeta(body, donorRank(), amount)

  // Jalur cadangan: transfer manual. Selalu tersedia, tidak bergantung gateway.
  if (channel === 'manual') {
    const charge = makeManualCharge({ orderId, amount, meta, returnUrl, creatorHandle })
    charges.set(charge.payId, charge)
    console.log(`[MANUAL] ${orderId} → ${charge.payId} (kode ${charge.manualCode})`)
    return json(res, 201, publicCharge(charge))
  }

  // Saklar uji: paksa QRIS gagal untuk memverifikasi jalur fallback manual.
  // Berlaku di kedua mode supaya jalur ini bisa diuji tanpa kunci API.
  if (process.env.FORCE_GATEWAY_DOWN === '1') {
    console.warn('[gateway] FORCE_GATEWAY_DOWN aktif — mensimulasikan gateway mati')
    return fail(res, 503, 'gateway_off', 'Gateway sedang offline (simulasi)')
  }

  if (LIVE) {
    const upstream = await fetch(`${JAGOAI_PAY_URL}/api/jagoai-pay/v1/charges`, {
      method: 'POST',
      headers: { 'X-JagoaiPay-Key': JAGOAI_PAY_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        appOrderId: orderId,
        amount,
        channel: 'auto',
        description: `Dukungan untuk ${creatorHandle ?? 'kreator'}`,
        customer: { name, email },
        metadata: { orderId, message },
        expiresInSeconds: PAY_EXPIRY_SECONDS,
      }),
    })

    const data = await upstream.json().catch(() => ({}))

    if (!upstream.ok) {
      const code = data?.error?.code ?? 'gateway_down'
      console.error('[LIVE] JagoAI Pay menolak:', code, data?.error?.message)
      // 5xx = gateway sendiri bermasalah → penonton boleh dialihkan ke manual.
      return fail(
        res,
        upstream.status >= 500 ? 503 : upstream.status,
        code,
        data?.error?.message ?? 'Gateway gagal',
      )
    }

    const charge = {
      payId: data.payId,
      orderId,
      amount,
      status: data.status ?? 'PENDING',
      createdAt: now(),
      expiresAt: new Date(data.expiresAt ?? now() + 900_000).getTime(),
    creatorHandle,
    meta,
      checkoutUrl: data.checkoutUrl,
      demo: false,
    }
    charges.set(charge.payId, charge)
    console.log(`[LIVE] ${orderId} → ${charge.payId}`)
    return json(res, 201, publicCharge(charge))
  }

  // MOCK
  const payId = id('pym')
  const charge = {
    payId,
    orderId,
    amount,
    status: 'PENDING',
    createdAt: now(),
    expiresAt: now() + 15 * 60_000,
    creatorHandle,
    meta,
    checkoutUrl: `http://localhost:${PORT}/pay/${payId}`,
    returnUrl: (returnUrl ?? '').replace('PAYID', payId),
    demo: true,
  }
  charges.set(payId, charge)
  console.log(`[MOCK] ${orderId} → ${payId} (Rp${amount.toLocaleString('id-ID')})`)
  return json(res, 201, publicCharge(charge))
}

const publicCharge = (c) => ({
  payId: c.payId,
  checkoutUrl: c.checkoutUrl,
  status: isExpired(c) && c.status === 'PENDING' ? 'EXPIRED' : c.status,
  amount: c.amount,
  expiresAt: new Date(c.expiresAt).toISOString(),
  demo: c.demo,
  // Variabel template alert: {name} {amount} {message} {creator} {rank}
  // {greeting} — plus {item} {qty} {unitPrice} {total} untuk Traktir Kopi.
  meta: c.meta,
  ...(c.channel === 'manual'
    ? {
        channel: 'manual',
        payableAmount: c.payableAmount,
        manualCode: c.manualCode,
        bank: {
          name: 'BRI',
          number: '0123-4567-8901-234',
          holder: 'JagoAI',
        },
      }
    : {}),
})

/* ------------------------------------------------------------------ */
/* LIVE: tagihan yang belum lunas tidak akan berubah sendiri tanpa    */
/* webhook. Tanyakan langsung ke gateway — dibatasi 1x / 5 detik.     */
/* ------------------------------------------------------------------ */

const POLL_MIN_INTERVAL = 5_000
const OPEN_STATUS = new Set(['PENDING', 'REVIEW'])

async function refreshFromGateway(c) {
  if (!LIVE || !c || !OPEN_STATUS.has(c.status) || c.channel === 'manual') return c
  if (c.lastPollAt && Date.now() - c.lastPollAt < POLL_MIN_INTERVAL) return c
  c.lastPollAt = Date.now()
  try {
    const r = await fetch(
      `${JAGOAI_PAY_URL}/api/jagoai-pay/v1/charges/${encodeURIComponent(c.payId)}`,
      { headers: { 'X-JagoaiPay-Key': JAGOAI_PAY_KEY } },
    )
    if (!r.ok) return c
    const d = await r.json().catch(() => null)
    if (d?.status && d.status !== c.status) {
      console.log(`[LIVE] ${c.payId} ${c.status} → ${d.status}`)
      c.status = d.status
    }
    if (d?.paidAt) c.paidAt = new Date(d.paidAt).toISOString()
    if (c.status === 'PAID' && !c.paidAt) c.paidAt = new Date().toISOString()
  } catch (e) {
    console.warn('[LIVE] cek status gagal:', e.message)
  }
  return c
}

/* ------------------------------------------------------------------ */
/* GET /donations/:payId                                               */
/* ------------------------------------------------------------------ */

async function getDonation(res, payId) {
  const c = charges.get(payId)
  if (!c) return fail(res, 404, 'not_found', 'Tagihan tidak ditemukan')
  await refreshFromGateway(c)
  if (isExpired(c) && c.status === 'PENDING') c.status = 'EXPIRED'
  return json(res, 200, {
    payId: c.payId,
    status: c.status,
    amount: c.amount,
    paidAt: c.paidAt ?? null,
    // Variabel template alert: {name} {amount} {message} {creator} {rank}
    // {greeting} — plus {item} {qty} {unitPrice} {total} untuk Traktir Kopi.
    meta: c.meta,
    // Dipakai halaman terima kasih untuk tahu apakah masa bayar masih terbuka:
    // gateway bisa menandai FAILED padahal QR masih berlaku sampai expiresAt.
    expiresAt: new Date(c.expiresAt).toISOString(),
    checkoutUrl: c.checkoutUrl ?? null,
    ...(c.channel === 'manual'
      ? {
          channel: 'manual',
          payableAmount: c.payableAmount,
          manualCode: c.manualCode,
          bank: {
            name: 'BRI',
            number: '0123-4567-8901-234',
            holder: 'JagoAI',
          },
        }
      : {}),
  })
}

function getOverlayAlerts(res, url) {
  const handle = url.searchParams.get('handle')
  const after = Number(url.searchParams.get('after') || 0)
  if (!handle || !Number.isFinite(after)) return fail(res, 400, 'validation', 'handle dan after wajib valid')
  const recentAfter = Math.max(after, Date.now() - 5 * 60_000)
  const events = [...charges.values()]
    .filter((c) => c.creatorHandle === handle && c.status === 'PAID' && Date.parse(c.paidAt || '') > recentAfter)
    .sort((a, b) => Date.parse(a.paidAt) - Date.parse(b.paidAt))
    .map((c) => ({ id: c.payId, name: c.meta.name, amount: c.amount, message: c.meta.message,
      mediaUrl: c.meta.mediaUrl || null, mediaType: c.meta.mediaType || null, paidAt: c.paidAt }))
  return json(res, 200, { events, cursor: events.length ? Date.parse(events.at(-1).paidAt) : after })
}

/* ------------------------------------------------------------------ */
/* POST /donations/:payId/pay  — simulasi tombol "saya sudah bayar"    */
/* ------------------------------------------------------------------ */

function simulatePay(res, payId) {
  const c = charges.get(payId)
  if (!c) return fail(res, 404, 'not_found', 'Tagihan tidak ditemukan')
  if (c.status !== 'PENDING') return json(res, 200, { payId, status: c.status })

  c.status = 'PAID'
  c.paidAt = new Date().toISOString()
  console.log(`[MOCK] ${c.payId} → PAID`)

  // Kirim webhook ke backend sendiri, meniru charge.paid dari JagoAI Pay.
  fireWebhook(c).catch((e) => console.error('[webhook] gagal:', e.message))
  return json(res, 200, { payId, status: c.status })
}

/* ------------------------------------------------------------------ */
/* Webhook keluar — meniru perilaku JagoAI Pay                         */
/* ------------------------------------------------------------------ */

async function fireWebhook(c) {
  const target = process.env.WEBHOOK_TARGET
  if (!target) {
    console.log('[webhook] WEBHOOK_TARGET belum diisi — dilewati')
    return
  }
  const body = JSON.stringify({
    apiVersion: '2026-11-01',
    eventId: id('evt'),
    event: 'charge.paid',
    occurredAt: new Date().toISOString(),
    attempt: 0,
    data: { payId: c.payId, status: 'PAID', amount: c.amount, metadata: c.meta },
  })

  // Tanda tangan asli, supaya penerima benar-benar menguji jalur verifikasi.
  const t = Math.floor(Date.now() / 1000)
  const signature = createHmac('sha256', WEBHOOK_SECRET).update(`${t}.${body}`).digest('hex')

  const res = await fetch(target, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-JagoaiPay-Signature': `t=${t},v1=${signature}`,
      'X-JagoaiPay-Event': 'charge.paid',
    },
    body,
  })
  console.log(`[webhook] → ${target} : ${res.status}`)
}

/* ------------------------------------------------------------------ */
/* Halaman bayar mock (pengganti halaman JagoAI Pay saat mode MOCK)    */
/* ------------------------------------------------------------------ */

async function payPage(res, payId) {
  const c = charges.get(payId)
  if (!c) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
    return res.end('<h1>Tagihan tidak ditemukan</h1>')
  }

  const html = await readFile(join(ROOT, 'pay.html'), 'utf8')
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
  res.end(
    html
      .replaceAll('{{PAY_ID}}', c.payId)
      .replaceAll('{{AMOUNT}}', c.amount.toLocaleString('id-ID'))
      .replaceAll('{{NAME}}', c.meta.name ?? 'Pendukung')
      .replaceAll('{{MESSAGE}}', c.meta.message ?? '')
      .replaceAll('{{STATUS}}', c.status)
      .replaceAll('{{RETURN_URL}}', c.returnUrl ?? ''),
  )
}

/* ------------------------------------------------------------------ */
/* POST /webhooks/jagoai-pay — penerima charge.paid dari JagoAI Pay    */
/* ------------------------------------------------------------------ */

/**
 * Verifikasi tanda tangan sesuai docs JagoAI Pay:
 *   header : X-JagoaiPay-Signature: t=<unix>,v1=<hex>
 *   rumus  : HMAC-SHA256(secret, `${t}.${rawBody}`)
 *   batas  : tolak kalau |now - t| > 300 detik
 *
 * Wajib memakai body MENTAH — bukan hasil JSON.parse lalu di-stringify ulang,
 * karena urutan key bisa berubah dan HMAC tidak akan cocok.
 */
function verifySignature(raw, header) {
  if (!WEBHOOK_SECRET) return { ok: false, reason: 'secret_belum_diisi' }
  if (!header) return { ok: false, reason: 'header_tidak_ada' }

  const parts = Object.fromEntries(
    header.split(',').map((p) => {
      const [k, v] = p.split('=')
      return [k?.trim(), v?.trim()]
    }),
  )

  const t = parts.t
  const v1 = parts.v1
  if (!t || !v1) return { ok: false, reason: 'format_header_salah' }

  const expected = createHmac('sha256', WEBHOOK_SECRET)
    .update(`${t}.${raw}`)
    .digest('hex')

  const a = Buffer.from(expected, 'utf8')
  const b = Buffer.from(v1, 'utf8')
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, reason: 'signature_tidak_cocok' }
  }

  const skew = Math.abs(Math.floor(Date.now() / 1000) - Number(t))
  if (!Number.isFinite(skew) || skew > 300) {
    return { ok: false, reason: 'timestamp_kedaluwarsa' }
  }

  return { ok: true }
}

/** eventId yang sudah diproses — cegah alert dobel saat retry. */
const seenEvents = new Set()

async function handleWebhook(req, res) {
  const { raw, data } = await readBody(req)
  const sig = req.headers['x-jagoaipay-signature']

  const check = verifySignature(raw, sig)
  if (!check.ok) {
    console.warn(`[webhook] DITOLAK: ${check.reason}`)
    return fail(res, 401, 'unauthorized', `Tanda tangan tidak sah (${check.reason})`)
  }

  if (seenEvents.has(data.eventId)) {
    console.log(`[webhook] duplikat ${data.eventId} — diabaikan`)
    return json(res, 200, { ok: true, duplicate: true })
  }
  seenEvents.add(data.eventId)

  const { event, data: payload } = data
  console.log(`[webhook] ${event} payId=${payload?.payId} status=${payload?.status}`)

  if (event === 'charge.paid') {
    const c = charges.get(payload.payId)
    if (c) {
      c.status = 'PAID'
      c.paidAt = data.occurredAt ?? new Date().toISOString()
      console.log(`[webhook] ✓ ${payload.payId} ditandai PAID`)
    } else {
      console.warn(`[webhook] payId ${payload.payId} tidak dikenal`)
    }
  }

  // Balas cepat (< 8 detik) supaya JagoAI Pay tidak menganggap gagal.
  return json(res, 200, { ok: true })
}

/* ------------------------------------------------------------------ */
/* POST /donations/:payId/proof — penonton mengaku sudah transfer      */
/* ------------------------------------------------------------------ */

/**
 * Tidak menandai PAID. Hanya memindahkan ke REVIEW supaya moderator yang
 * memverifikasi. Alert tetap tidak muncul sampai moderator menekan tombol
 * verifikasi — sama seperti alur manual pada rancangan awal.
 */
function submitProof(res, payId) {
  const c = charges.get(payId)
  if (!c) return fail(res, 404, 'not_found', 'Tagihan tidak ditemukan')
  if (c.channel !== 'manual') {
    return fail(res, 400, 'validation', 'Tagihan ini bukan transfer manual')
  }
  if (c.status === 'PAID') return json(res, 200, { payId, status: c.status })

  c.status = 'REVIEW'
  c.proofAt = new Date().toISOString()
  console.log(`[MANUAL] ${c.payId} → REVIEW (menunggu verifikasi moderator)`)
  return json(res, 200, { payId, status: c.status })
}

/* ------------------------------------------------------------------ */
/* Router                                                              */
/* ------------------------------------------------------------------ */

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`)
  const { pathname } = url

  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS)
    return res.end()
  }

  try {
    if (req.method === 'POST' && pathname === '/webhooks/jagoai-pay') {
      return await handleWebhook(req, res)
    }

    if (req.method === 'POST' && pathname === '/donations') return await createDonation(req, res)
    if (req.method === 'GET' && pathname === '/overlay/alerts') return getOverlayAlerts(res, url)
    if (req.method === 'POST' && pathname === '/uploads/media') return await uploadMedia(req, res)

    const up = pathname.match(/^\/uploads\/([^/]+)$/)
    if (up && req.method === 'GET') return await serveUpload(res, up[1])

    const m = pathname.match(/^\/donations\/([^/]+)(\/pay|\/proof)?$/)
    if (m) {
      const [, payId, action] = m
      if (action === '/pay' && req.method === 'POST') return simulatePay(res, payId)
      if (action === '/proof' && req.method === 'POST') return submitProof(res, payId)
      if (!action && req.method === 'GET') return getDonation(res, payId)
    }

    const p = pathname.match(/^\/pay\/([^/]+)$/)
    if (p && req.method === 'GET') return await payPage(res, p[1])

    if (pathname === '/health') {
      return json(res, 200, { ok: true, mode: LIVE ? 'LIVE' : 'MOCK', charges: charges.size })
    }

    fail(res, 404, 'not_found', 'Rute tidak dikenal')
  } catch (err) {
    console.error('[error]', err)
    fail(res, 500, 'internal', err.message === 'invalid_json' ? 'Body bukan JSON valid' : 'Kesalahan server')
  }
})

server.listen(PORT, () => {
  console.log(`\n  SosiaBuzz mock backend`)
  console.log(`  mode    : ${LIVE ? 'LIVE → pay.jagoai.dev' : 'MOCK (QRIS lokal, tanpa uang nyata)'}`)
  console.log(`  listen  : http://localhost:${PORT}`)
  console.log(`  health  : http://localhost:${PORT}/health\n`)
  if (!LIVE) {
    console.log('  Tambahkan JAGOAI_PAY_KEY di .env untuk mode LIVE.\n')
  }
})
