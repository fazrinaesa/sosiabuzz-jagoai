/**
 * Jalankan verifikasi backend melawan server MOCK sekali pakai.
 *
 * Kenapa tidak menembak server :4000 yang sedang jalan? Karena server itu
 * mungkin berjalan di mode LIVE (kalau .env berisi JAGOAI_PAY_KEY), sedangkan
 * verify.cjs menguji perilaku MOCK: QR lokal, status dari memori, dan tanda
 * tangan webhook dengan secret dev. Menembak server LIVE membuat 8 cek gagal
 * palsu.
 *
 * Jalankan: npm run verify:backend
 */
const { spawn } = require('node:child_process')
const { join } = require('node:path')

const ROOT = join(__dirname, '..')
const PORT = 4100
const BASE = `http://localhost:${PORT}`
const SECRET = 'dev-secret-lokal'

const child = spawn(process.execPath, [join('server', 'index.js')], {
  cwd: ROOT,
  env: {
    ...process.env,
    MOCK_PORT: String(PORT),
    JAGOAI_PAY_KEY: '',
    JAGOAI_PAY_WEBHOOK_SECRET: SECRET,
    PAY_EXPIRY_SECONDS: '',
    WEBHOOK_TARGET: '',
  },
  stdio: 'ignore',
})

let stop = () => {}
const shutdown = (code) => {
  stop()
  child.kill()
  process.exitCode = code
}

// Tunggu server siap, jangan menebak dengan sleep tetap.
const ready = async (deadline = Date.now() + 15000) => {
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`${BASE}/health`)
      if (r.ok && (await r.json()).mode === 'MOCK') return true
    } catch {}
    await new Promise((s) => setTimeout(s, 200))
  }
  return false
}

;(async () => {
  if (!(await ready())) {
    console.error('Server mock tidak siap di ' + BASE)
    return shutdown(1)
  }

  const verify = spawn(
    process.execPath,
    [join('server', 'verify.cjs')],
    {
      cwd: ROOT,
      env: { ...process.env, VERIFY_BASE: BASE, VERIFY_SECRET: SECRET },
      stdio: 'inherit',
    },
  )
  stop = () => verify.kill()
  verify.on('exit', (code) => shutdown(code ?? 1))
})()
