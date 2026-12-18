import { randomBytes } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { Readable } from 'node:stream'
import { join } from 'node:path'
import { uploadToCdn } from './cdn.js'

const MAX_FILE_BYTES = 20 * 1024 * 1024
const TYPES = {
  'image/jpeg': { ext: 'jpg', valid: (b) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) },
  'image/png': { ext: 'png', valid: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  'image/gif': { ext: 'gif', valid: (b) => ['GIF87a', 'GIF89a'].includes(b.toString('ascii', 0, 6)) },
  'video/mp4': { ext: 'mp4', valid: (b) => b.toString('ascii', 4, 8) === 'ftyp' },
  'video/webm': { ext: 'webm', valid: (b) => b.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])) },
}

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
}

function respond(res, status, body) {
  res.writeHead(status, { ...cors, 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body))
}

export async function uploadFile(req, res, { uploadDir, port, kind }) {
  if (Number(req.headers['content-length'] || 0) > MAX_FILE_BYTES + 10_000) {
    return respond(res, 413, { error: { code: 'FILE_TOO_LARGE', message: 'File terlalu besar untuk diproses' } })
  }
  let form
  try {
    const request = new Request(`http://localhost:${port}/upload`, {
      method: 'POST',
      headers: req.headers,
      body: Readable.toWeb(req),
      duplex: 'half',
    })
    form = await request.formData()
  } catch {
    return respond(res, 400, { error: { code: 'INVALID_UPLOAD', message: 'Form unggahan tidak valid' } })
  }
  const file = form.get('file')
  if (!file || typeof file.arrayBuffer !== 'function') {
    return respond(res, 400, { error: { code: 'MISSING_FILE', message: 'Pilih file untuk diunggah' } })
  }
  const mime = file.type
  const type = TYPES[mime]
  if (!type || (kind === 'image' && !['image/jpeg', 'image/png'].includes(mime))) {
    return respond(res, 400, { error: { code: 'INVALID_TYPE', message: 'Gunakan JPG, PNG, GIF, MP4, atau WebM' } })
  }
  const bytes = Buffer.from(await file.arrayBuffer())
  if (bytes.length > MAX_FILE_BYTES || !type.valid(bytes)) {
    return respond(res, 400, { error: { code: 'INVALID_FILE', message: 'File tidak valid atau terlalu besar' } })
  }
  const category = kind === 'image' ? String(form.get('kind') || 'cover') : 'donor'
  if (kind === 'image' && !['cover', 'avatar', 'item', 'overlay'].includes(category)) {
    return respond(res, 400, { error: { code: 'INVALID_KIND', message: 'Jenis gambar tidak dikenal' } })
  }
  if (process.env.KROOMBOX_API_KEY) {
    try {
      const asset = await uploadToCdn(bytes, mime, String(file.name || `${category}.${type.ext}`).slice(0, 200))
      return respond(res, 200, { data: { ...asset, kind: category, storage: 'cdn' } })
    } catch (error) {
      return respond(res, 502, { error: { code: 'CDN_UPLOAD_FAILED', message: error.message || 'Unggahan CDN gagal' } })
    }
  }
  if (process.env.NODE_ENV === 'production') {
    return respond(res, 503, { error: { code: 'CDN_NOT_CONFIGURED', message: 'KROOMBOX_API_KEY belum diatur di backend' } })
  }
  await mkdir(uploadDir, { recursive: true })
  const name = `${category}-${randomBytes(12).toString('hex')}.${type.ext}`
  await writeFile(join(uploadDir, name), bytes)
  respond(res, 200, { data: { url: `http://localhost:${port}/uploads/${name}`, kind: category, mime, size: bytes.length, storage: 'local' } })
}

export async function serveUpload(res, uploadDir, name) {
  if (!/^[a-z]+-[a-f0-9]{24}\.(jpg|png|gif|mp4|webm)$/.test(name)) {
    return respond(res, 404, { error: { code: 'NOT_FOUND', message: 'Media tidak ditemukan' } })
  }
  let bytes
  try { bytes = await readFile(join(uploadDir, name)) } catch {
    return respond(res, 404, { error: { code: 'NOT_FOUND', message: 'Media tidak ditemukan' } })
  }
  const ext = name.split('.').at(-1)
  const mime = { jpg: 'image/jpeg', png: 'image/png', gif: 'image/gif', mp4: 'video/mp4', webm: 'video/webm' }[ext]
  res.writeHead(200, { ...cors, 'Content-Type': mime, 'Content-Length': bytes.length, 'Cache-Control': 'public, max-age=3600' })
  res.end(bytes)
}
