const DEFAULT_ORIGIN = 'https://api-cdn.kroombox.com'

function unwrap(value) {
  return value?.data?.file || value?.data?.asset || value?.data || value?.file || value?.asset || value || {}
}

function assetId(value) {
  const item = unwrap(value)
  const direct = item.id || item.fileId || item.file_id || item.trackingId || item.tracking_id
  if (direct) return String(direct)
  const tracking = item.statusUrl || item.trackingUrl || item.sseUrl
  return tracking?.match(/\/status\/([^/?]+)/)?.[1] || null
}

function assetUrl(value) {
  const item = unwrap(value)
  const url = item.deliveryUrl || item.delivery_url || item.publicUrl || item.public_url || item.finalUrl || item.cdnUrl || item.viewUrl || item.fileUrl || item.url || item.signedUrl || item.signed_url || null
  return url && !String(url).includes('/api/bridge/status/') ? url : null
}

function authVariants(key) {
  const customHeader = process.env.KROOMBOX_AUTH_HEADER
  if (customHeader) {
    return [{ [customHeader]: `${process.env.KROOMBOX_AUTH_PREFIX || ''}${key}` }]
  }
  return [{ 'x-api-key': key }]
}

async function cdnFetch(origin, path, options, key) {
  const variants = authVariants(key)
  let response
  for (const headers of variants) {
    response = await fetch(`${origin}${path}`, {
      ...options,
      headers: { ...headers, ...(options?.headers || {}) },
      signal: AbortSignal.timeout(30000),
    })
    if (![401, 403].includes(response.status)) break
  }
  return response
}

async function waitForReady(origin, tracking, key) {
  const url = new URL(tracking, origin)
  if (url.origin !== new URL(origin).origin) throw new Error('URL pelacakan CDN tidak valid')
  const response = await cdnFetch(origin, `${url.pathname}${url.search}`, {
    method: 'GET',
    headers: { Accept: 'text/event-stream' },
  }, key)
  if (!response.ok || !response.body) return null
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let eventName = ''
  let dataLines = []
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')
      let breakAt
      while ((breakAt = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, breakAt)
        buffer = buffer.slice(breakAt + 1)
        if (line.startsWith('event:')) eventName = line.slice(6).trim()
        else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim())
        else if (!line.trim()) {
          let data = {}
          try { data = JSON.parse(dataLines.join('\n')) } catch { /* progress text */ }
          const state = String(eventName || data.status || data.state || '').toLowerCase()
          if (state === 'failed') throw new Error('CDN gagal memproses aset')
          if (state === 'ready') return assetUrl(data)
          eventName = ''
          dataLines = []
        }
      }
    }
  } finally {
    await reader.cancel().catch(() => {})
  }
  return null
}

export async function uploadToCdn(bytes, mime, fileName) {
  const key = process.env.KROOMBOX_API_KEY
  if (!key) throw new Error('KROOMBOX_API_KEY belum diatur di backend')
  const origin = (process.env.KROOMBOX_CDN_URL || DEFAULT_ORIGIN).replace(/\/$/, '')
  const body = new FormData()
  body.append('file', new Blob([bytes], { type: mime }), fileName)
  const uploaded = await cdnFetch(origin, '/api/bridge/upload', { method: 'POST', body }, key)
  if (!uploaded.ok) throw new Error(`CDN menolak unggahan (HTTP ${uploaded.status})`)
  const result = await uploaded.json()
  const id = assetId(result)
  if (!id) throw new Error('CDN tidak mengembalikan ID aset')

  const initialState = String(unwrap(result).status || '').toLowerCase()
  let url = ['uploading', 'processing', 'pending'].includes(initialState) ? null : assetUrl(result)
  if (!url) {
    const tracking = unwrap(result).tracking || unwrap(result).statusUrl || `/api/bridge/status/${encodeURIComponent(id)}`
    try { url = await waitForReady(origin, tracking, key) } catch (error) {
      if (error.message === 'CDN gagal memproses aset') throw error
      // Metadata polling below covers intermittent SSE connections.
    }
  }
  for (let attempt = 0; attempt < 60 && !url; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 2000))
    const metadata = await cdnFetch(origin, `/api/bridge/files/${encodeURIComponent(id)}?sign=1`, { method: 'GET' }, key)
    if (metadata.status === 404) continue
    if (!metadata.ok) throw new Error(`CDN gagal membaca aset (HTTP ${metadata.status})`)
    const item = await metadata.json()
    const state = String(unwrap(item).status || '').toLowerCase()
    if (state === 'failed') throw new Error('CDN gagal memproses aset')
    if (!['uploading', 'processing', 'pending'].includes(state)) url = assetUrl(item)
  }
  if (!url) throw new Error('CDN belum menyelesaikan unggahan')
  return { assetId: id, url: new URL(url, `${origin}/`).href, mime, size: bytes.length }
}
