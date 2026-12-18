/**
 * Verifikasi runtime backend — dipakai sebagai bukti uji.
 * Jalankan: node server/verify.cjs
 */
const SECRET = process.env.VERIFY_SECRET ?? 'dev-secret-lokal'
const crypto = require('node:crypto')
const BASE = process.env.VERIFY_BASE ?? 'http://localhost:4000'

const sign = (t, b) => crypto.createHmac('sha256', SECRET).update(t + '.' + b).digest('hex')

async function call(path, opts) {
  const r = await fetch(BASE + path, opts)
  const text = await r.text()
  try {
    return { status: r.status, data: JSON.parse(text) }
  } catch {
    return { status: r.status, data: text }
  }
}

const post = (path, body) =>
  call(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

let pass = 0
let fail = 0
const check = (label, ok, detail = '') => {
  console.log(`  ${ok ? '✓' : '✗'} ${label}${detail ? ' — ' + detail : ''}`)
  if (ok) pass += 1
  else fail += 1
}

;(async () => {
  console.log('\n== health ==')
  const h = await call('/health')
  check('GET /health', h.status === 200 && h.data.ok, `mode=${h.data.mode}`)

  console.log('\n== validasi input ==')
  const low = await post('/donations', { orderId: 'v1', amount: 5000, email: 'a@b.co' })
  check('nominal < minimum ditolak', low.status === 400, low.data?.error?.code)

  const bad = await post('/donations', { orderId: 'v2', amount: 10000, email: 'salah' })
  check('email tidak valid ditolak', bad.status === 400, bad.data?.error?.code)

  console.log('\n== buat tagihan ==')
  const c1 = await post('/donations', {
    orderId: 'verify_' + Date.now(),
    amount: 10000,
    name: 'Nisa',
    email: 'nisa@example.com',
    message: 'Uji verifikasi',
    greeting: 'Semangat!',
    creatorHandle: 'diormajorie',
    isAnonymous: false,
    hideEmail: false,
    returnUrl: 'http://localhost:5173/diormajorie/thank-you?payId=PAYID',
  })
  check('POST /donations', c1.status === 201 && !!c1.data.payId, c1.data.payId)
  const payId = c1.data.payId

  const c2 = await post('/donations', {
    orderId: 'verify_dup',
    amount: 10000,
    email: 'nisa@example.com',
  })
  const c3 = await post('/donations', {
    orderId: 'verify_dup',
    amount: 10000,
    email: 'nisa@example.com',
  })
  check('idempoten orderId sama', c2.data.payId === c3.data.payId)

  console.log('\n== halaman bayar ==')
  const page = await call('/pay/' + payId)
  check('GET /pay/:payId', page.status === 200 && String(page.data).includes('canvas'))
  const returnMatch = String(page.data).match(/const RETURN_URL = '([^']*)'/)
  check(
    'returnUrl diisi payId asli',
    !!returnMatch && returnMatch[1].includes(payId),
    returnMatch?.[1],
  )

  console.log('\n== status awal ==')
  const s1 = await call('/donations/' + payId)
  check('status PENDING', s1.data.status === 'PENDING')

  console.log('\n== kontrak status (dipakai halaman terima kasih) ==')
  check(
    'expiresAt dikirim dan masih di masa depan',
    !!s1.data.expiresAt && new Date(s1.data.expiresAt).getTime() > Date.now(),
    s1.data.expiresAt,
  )
  check(
    'checkoutUrl dikirim',
    typeof s1.data.checkoutUrl === 'string' && s1.data.checkoutUrl.length > 0,
    s1.data.checkoutUrl,
  )

  console.log('\n== meta untuk template alert ==')
  const m = s1.data.meta ?? {}
  check('name terkirim', m.name === 'Nisa', m.name)
  check('creator terkirim', m.creatorHandle === 'diormajorie', m.creatorHandle)
  check('rank angka >= 1', Number.isInteger(m.rank) && m.rank >= 1, String(m.rank))
  check('isAnonymous tersimpan', m.isAnonymous === false, String(m.isAnonymous))
  check('hideEmail tersimpan', m.hideEmail === false, String(m.hideEmail))
  check('greeting tersimpan', m.greeting === 'Semangat!', m.greeting)
  check('pesan tersimpan apa adanya', m.message === 'Uji verifikasi', m.message)

  // Pesan kosong harus tetap kosong — bukan diisi "Tanpa pesan" oleh frontend.
  const cEmpty = await post('/donations', {
    orderId: 'verify_kosong_' + Date.now(),
    amount: 10000,
    name: 'Bagas',
    email: 'bagas@example.com',
    message: '',
    creatorHandle: 'diormajorie',
  })
  check(
    'pesan kosong tetap kosong (bukan "Tanpa pesan")',
    cEmpty.data?.meta?.message === '',
    JSON.stringify(cEmpty.data?.meta?.message),
  )
  check(
    'rank naik untuk donasi berikutnya',
    cEmpty.data?.meta?.rank > m.rank,
    `${m.rank} → ${cEmpty.data?.meta?.rank}`,
  )

  console.log('\n== verifikasi tanda tangan webhook ==')
  const body = JSON.stringify({
    apiVersion: '2026-11-01',
    eventId: 'evt_' + Date.now(),
    event: 'charge.paid',
    occurredAt: new Date().toISOString(),
    attempt: 0,
    data: { payId, status: 'PAID', amount: 10000, metadata: {} },
  })
  const t = Math.floor(Date.now() / 1000)
  const wh = (sig) =>
    call('/webhooks/jagoai-pay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-JagoaiPay-Signature': sig },
      body,
    })

  const okSig = await wh(`t=${t},v1=${sign(t, body)}`)
  check('signature sah diterima', okSig.status === 200)

  const badSig = await wh(`t=${t},v1=${'a'.repeat(64)}`)
  check('signature salah ditolak', badSig.status === 401, badSig.data?.error?.message)

  const oldSig = await wh(`t=${t - 400},v1=${sign(t - 400, body)}`)
  check('timestamp kedaluwarsa ditolak', oldSig.status === 401, oldSig.data?.error?.message)

  const noSig = await wh('')
  check('tanpa header ditolak', noSig.status === 401, noSig.data?.error?.message)

  console.log('\n== efek webhook ==')
  const s2 = await call('/donations/' + payId)
  check('status jadi PAID', s2.data.status === 'PAID', s2.data.paidAt ?? '')

  console.log('\n== idempotensi webhook ==')
  const dup = await wh(`t=${t},v1=${sign(t, body)}`)
  check('eventId duplikat diabaikan', dup.data?.duplicate === true)

  console.log('\n== 404 ==')
  const nf = await call('/donations/pym_tidakada')
  check('payId tak dikenal', nf.status === 404)

  console.log('\n== transfer manual (jalur cadangan) ==')
  const man = await post('/donations', {
    orderId: 'verify_manual_' + Date.now(),
    amount: 10000,
    name: 'Nisa',
    email: 'nisa@example.com',
    channel: 'manual',
  })
  check('tagihan manual dibuat', man.status === 201 && !!man.data.payId, man.data.payId)
  check('kode unik 3 digit', /^\d{3}$/.test(man.data.manualCode ?? ''), man.data.manualCode)
  check(
    'nominal = amount + kode',
    man.data.payableAmount === 10000 + Number(man.data.manualCode),
    `${man.data.amount} → ${man.data.payableAmount}`,
  )
  check('data bank dikirim', man.data.bank?.number != null, man.data.bank?.name)

  const proof = await call(`/donations/${man.data.payId}/proof`, { method: 'POST' })
  check('konfirmasi transfer → REVIEW', proof.data?.status === 'REVIEW', proof.data?.status)

  const afterProof = await call(`/donations/${man.data.payId}`)
  check(
    'TIDAK langsung PAID (menunggu moderator)',
    afterProof.data.status === 'REVIEW',
    afterProof.data.status,
  )

  const proofOnQris = await call(`/donations/${payId}/proof`, { method: 'POST' })
  check('konfirmasi ditolak untuk tagihan QRIS', proofOnQris.status === 400)

  console.log(`\n${'='.repeat(46)}`)
  console.log(`  LULUS: ${pass}   GAGAL: ${fail}`)
  console.log(`${'='.repeat(46)}\n`)

  // Set exitCode, jangan process.exit() — di Windows itu memicu assertion
  // libuv kalau handle fetch masih terbuka.
  process.exitCode = fail === 0 ? 0 : 1
})()
