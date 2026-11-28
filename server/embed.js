// Backend de embeddings: POST /api/embed → proveedor compatible con OpenAI (/v1/embeddings).
// Si el proveedor no expone embeddings, responde 501 y el cliente usa búsqueda léxica sin romperse.
import { createRateLimiter } from './tts.js'

const MAX_BODY = 64 * 1024

const sendJson = (res, status, data, extra = {}) => {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  for (const [k, v] of Object.entries(extra)) res.setHeader(k, v)
  res.end(JSON.stringify(data))
}

function readJson(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body)
  return new Promise((resolve, reject) => {
    let size = 0
    const parts = []
    req.on('data', (c) => {
      size += c.length
      if (size > MAX_BODY) { reject(Object.assign(new Error('too_large'), { code: 'too_large' })); req.destroy(); return }
      parts.push(c)
    })
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(parts).toString('utf8') || '{}')) } catch { reject(Object.assign(new Error('bad_json'), { code: 'bad_json' })) }
    })
    req.on('error', reject)
  })
}

export function createEmbedHandler({
  getConfig,
  auth = async () => ({ ok: true, userId: 'local' }),
  limiter = createRateLimiter({ maxRequests: 60, maxChars: 120_000 }),
  fetchImpl = fetch,
}) {
  return async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { error: { code: 'method_not_allowed', message: 'Usa POST.' } }, { Allow: 'POST' })

    const identity = await auth(req)
    if (!identity.ok) return sendJson(res, identity.status || 401, { error: { code: identity.code, message: identity.message } })

    let body
    try { body = await readJson(req) } catch {
      return sendJson(res, 400, { error: { code: 'bad_json', message: 'JSON inválido.' } })
    }

    const inputs = (Array.isArray(body?.input) ? body.input : typeof body?.input === 'string' ? [body.input] : [])
      .map((s) => String(s ?? '').trim().slice(0, 4000))
      .filter(Boolean)
      .slice(0, 32)
    if (!inputs.length) return sendJson(res, 400, { error: { code: 'invalid_request', message: 'input es obligatorio.' } })

    const chars = inputs.reduce((n, s) => n + s.length, 0)
    const limit = limiter(identity.userId || req.socket?.remoteAddress || 'local', chars)
    if (!limit.ok) return sendJson(res, 429, { error: { code: 'rate_limited', message: 'Demasiadas solicitudes de embeddings.' } }, { 'Retry-After': String(limit.retryAfter) })

    const cfg = getConfig()
    if (!cfg?.url) return sendJson(res, 501, { error: { code: 'embeddings_unavailable', message: 'Proveedor de embeddings no configurado.' } })

    const headers = { 'Content-Type': 'application/json' }
    if (cfg.token) headers.Authorization = `Bearer ${cfg.token}`

    try {
      const r = await fetchImpl(`${cfg.url.replace(/\/+$/, '')}/v1/embeddings`, {
        method: 'POST',
        headers,
        signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({ model: cfg.model || 'text-embedding-3-small', input: inputs }),
      })
      if (r.status === 404 || r.status === 501) {
        return sendJson(res, 501, { error: { code: 'embeddings_unsupported', message: 'El proveedor actual no soporta /v1/embeddings.' } })
      }
      if (!r.ok) return sendJson(res, 502, { error: { code: 'upstream_error', message: `Embeddings respondió ${r.status}.` } })
      const d = await r.json()
      const embeddings = (d.data || []).map((x) => x.embedding).filter(Array.isArray)
      if (!embeddings.length) return sendJson(res, 502, { error: { code: 'empty_embeddings', message: 'Sin vectores en la respuesta.' } })
      return sendJson(res, 200, { embeddings })
    } catch {
      return sendJson(res, 502, { error: { code: 'connection_error', message: 'Sin conexión con el servicio de embeddings.' } })
    }
  }
}
