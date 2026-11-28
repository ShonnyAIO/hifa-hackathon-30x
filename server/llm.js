// Backend de IA: GET /api/llm (salud) y POST /api/llm → ShonnyProxy en el servidor.
// SHONNY_PROXY_TOKEN vive solo aquí; el navegador nunca lo ve.
import { createRateLimiter } from './tts.js'

const MAX_BODY = 64 * 1024
const ROLES = new Set(['system', 'user', 'assistant'])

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

export function validateMessages(body) {
  if (!Array.isArray(body?.messages) || !body.messages.length || body.messages.length > 50) {
    return { error: 'messages debe ser un arreglo de 1 a 50 mensajes.' }
  }
  const messages = []
  let chars = 0
  for (const m of body.messages) {
    if (!m || !ROLES.has(m.role) || typeof m.content !== 'string' || !m.content.trim()) {
      return { error: 'Cada mensaje debe tener role (system|user|assistant) y content.' }
    }
    const content = m.content.slice(0, 12000)
    chars += content.length
    messages.push({ role: m.role, content })
  }
  const model = typeof body.model === 'string' && /^[\w./:-]{1,80}$/.test(body.model) ? body.model : 'shonny-proxy-unified'
  return { messages, model, chars }
}

export function createLlmHandler({
  getConfig,
  auth = async () => ({ ok: true, userId: 'local' }),
  limiter = createRateLimiter({ maxRequests: 30, maxChars: 120_000 }),
  fetchImpl = fetch,
}) {
  return async (req, res) => {
    const cfg = getConfig()
    const baseUrl = (cfg?.url || 'http://localhost:3000').replace(/\/+$/, '')

    if (req.method === 'GET') {
      try {
        const r = await fetchImpl(`${baseUrl}/health`, { signal: AbortSignal.timeout(6000) })
        if (!r.ok) return sendJson(res, 502, { error: { code: 'upstream_error', message: `El motor de IA respondió ${r.status}.` } })
        // Solo el estado: qué proveedores y modelos hay detrás es información interna.
        return sendJson(res, 200, { status: 'ok', serverSide: true })
      } catch {
        return sendJson(res, 502, { error: { code: 'connection_error', message: 'Sin conexión con el motor de IA.' } })
      }
    }

    if (req.method !== 'POST') {
      return sendJson(res, 405, { error: { code: 'method_not_allowed', message: 'Usa GET o POST.' } }, { Allow: 'GET, POST' })
    }

    const identity = await auth(req)
    if (!identity.ok) {
      return sendJson(res, identity.status || 401, { error: { code: identity.code || 'unauthorized', message: identity.message } })
    }

    let body
    try { body = await readJson(req) } catch (e) {
      return e.code === 'too_large'
        ? sendJson(res, 413, { error: { code: 'too_large', message: 'Solicitud demasiado grande.' } })
        : sendJson(res, 400, { error: { code: 'bad_json', message: 'JSON inválido.' } })
    }

    const { messages, model, chars, error } = validateMessages(body)
    if (error) return sendJson(res, 400, { error: { code: 'invalid_request', message: error } })

    const key = identity.userId || req.socket?.remoteAddress || 'local'
    const limit = limiter(key, chars)
    if (!limit.ok) {
      return sendJson(res, 429, { error: { code: 'rate_limited', message: 'Demasiadas consultas de IA; espera un momento.' } }, { 'Retry-After': String(limit.retryAfter) })
    }

    const headers = { 'Content-Type': 'application/json' }
    if (cfg?.token) headers.Authorization = `Bearer ${cfg.token}`

    let r
    try {
      r = await fetchImpl(`${baseUrl}/v1/chat/completions`, {
        method: 'POST',
        headers,
        signal: AbortSignal.timeout(60_000),
        body: JSON.stringify({ model, messages }),
      })
    } catch (e) {
      const msg = e.name === 'TimeoutError' ? 'El motor de IA tardó más de 60 s.' : 'Sin conexión con el motor de IA.'
      return sendJson(res, e.name === 'TimeoutError' ? 504 : 502, { error: { code: 'upstream_timeout', message: msg } })
    }

    if (!r.ok) {
      return sendJson(res, r.status === 401 ? 502 : r.status, {
        error: { code: 'upstream_error', message: r.status === 401 ? 'El motor de IA rechazó la credencial del servidor.' : `El motor de IA respondió ${r.status}.` },
      })
    }

    const d = await r.json()
    if (d.error) return sendJson(res, 502, { error: { code: 'provider_error', message: 'El motor de IA no pudo responder; intenta de nuevo.' } })
    const text = d.choices?.[0]?.message?.content?.trim()
    if (!text) return sendJson(res, 502, { error: { code: 'empty_response', message: 'El proveedor devolvió una respuesta vacía.' } })
    return sendJson(res, 200, { text, serverSide: true })
  }
}
