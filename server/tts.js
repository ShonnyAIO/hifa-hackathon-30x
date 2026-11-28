// Backend de voz: POST /api/tts → Sol (buildsol) → audio/mpeg en streaming.
// La clave SOL_API_KEY vive solo aquí (servidor); el navegador nunca la ve.
import { APIError, AbortError, TimeoutError } from 'buildsol'
import { MAX_TTS_CHARS } from '../src/tts-text.js'

const MAX_BODY = 16 * 1024
const FORWARD = ['x-request-id', 'x-characters', 'x-sample-rate', 'x-voice-id', 'x-model-version', 'x-sol-warning']

// Límite por cliente para que /api/tts no sea un proxy abierto que consuma créditos.
export function createRateLimiter({ windowMs = 60_000, maxRequests = 20, maxChars = 8_000, now = Date.now } = {}) {
  const hits = new Map()
  return (key, chars) => {
    const t = now()
    const h = hits.get(key)
    const cur = h && t - h.start < windowMs ? h : { start: t, requests: 0, chars: 0 }
    if (cur.requests + 1 > maxRequests || cur.chars + chars > maxChars) {
      hits.set(key, cur)
      return { ok: false, retryAfter: Math.ceil((cur.start + windowMs - t) / 1000) }
    }
    cur.requests += 1
    cur.chars += chars
    hits.set(key, cur)
    return { ok: true }
  }
}

const sendError = (res, status, code, message, extra = {}) => {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  for (const [k, v] of Object.entries(extra)) res.setHeader(k, v)
  res.end(JSON.stringify({ error: { code, message } }))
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

export function validate(body) {
  const text = typeof body?.text === 'string' ? body.text.trim() : ''
  if (!text) return { error: 'El texto es obligatorio.' }
  if ([...text].length > MAX_TTS_CHARS) return { error: `El texto supera ${MAX_TTS_CHARS} caracteres; divídelo por frases.` }
  const params = { text, output_format: 'mp3', speed: 1.0 }
  if (body.speed !== undefined) {
    const s = Number(body.speed)
    if (!Number.isFinite(s) || s < 0.5 || s > 2) return { error: 'speed debe estar entre 0.5 y 2.0.' }
    params.speed = s
  }
  if (body.voice_id !== undefined && body.voice_id !== '') {
    if (typeof body.voice_id !== 'string' || !/^[\w-]{1,100}$/.test(body.voice_id)) return { error: 'voice_id inválido.' }
    params.voice_id = body.voice_id
  }
  return { params }
}

const MESSAGES = {
  400: 'Sol rechazó los datos del audio.',
  401: 'La clave SOL_API_KEY es inválida, está deshabilitada o expiró.',
  402: 'Saldo de voz insuficiente en Sol.',
  403: 'La clave de Sol no tiene permiso para texto a voz.',
  404: 'La voz solicitada no existe.',
  429: 'Sol está limitando las solicitudes; intenta en unos segundos.',
}

// getSol() devuelve un cliente Sol o null si falta la clave.
export function createTtsHandler({ getSol, limiter = createRateLimiter(), log = console }) {
  return async (req, res) => {
    if (req.method !== 'POST') return sendError(res, 405, 'method_not_allowed', 'Usa POST.', { Allow: 'POST' })

    let body
    try { body = await readJson(req) } catch (e) {
      return e.code === 'too_large' ? sendError(res, 413, 'too_large', 'Solicitud demasiado grande.') : sendError(res, 400, 'bad_json', 'JSON inválido.')
    }
    const { params, error } = validate(body)
    if (error) return sendError(res, 400, 'invalid_request', error)

    const sol = getSol()
    if (!sol) return sendError(res, 503, 'missing_key', 'Falta SOL_API_KEY en el servidor. Agrégala en .env.local y reinicia npm run dev.')

    const limit = limiter(req.socket?.remoteAddress || 'local', [...params.text].length)
    if (!limit.ok) return sendError(res, 429, 'rate_limited', 'Demasiadas solicitudes de voz; espera un momento.', { 'Retry-After': String(limit.retryAfter) })

    const controller = new AbortController()
    res.on('close', () => { if (!res.writableEnded) controller.abort() })

    let stream
    try {
      stream = await sol.speech.stream(params, { signal: controller.signal, timeoutMs: 30_000 })
    } catch (e) {
      if (e instanceof APIError) {
        const status = e.status && e.status >= 400 ? e.status : 502
        log.warn?.(`[tts] Sol ${status} ${e.code || ''} request_id=${e.requestId || '-'}`)
        const extra = status === 429 && e.headers?.get('retry-after') ? { 'Retry-After': e.headers.get('retry-after') } : {}
        return sendError(res, status >= 500 ? 502 : status, e.code || 'sol_error', MESSAGES[status] || 'Sol no pudo generar el audio.', extra)
      }
      if (e instanceof AbortError) return
      if (e instanceof TimeoutError) return sendError(res, 504, 'timeout', 'Sol tardó demasiado en responder.')
      log.error?.('[tts] error de conexión con Sol:', e?.message)
      return sendError(res, 502, 'connection_error', 'No hay conexión con Sol.')
    }

    res.statusCode = 200
    res.setHeader('Content-Type', stream.headers.get('content-type') || 'audio/mpeg')
    res.setHeader('Cache-Control', 'no-store')
    for (const h of FORWARD) { const v = stream.headers.get(h); if (v) res.setHeader(h, v) }
    try {
      for await (const chunk of stream) {
        if (!res.write(chunk)) await new Promise((r) => res.once('drain', r))
      }
      res.end()
    } catch (e) {
      // Ya se enviaron bytes: no hay JSON posible; se corta la respuesta y no se reintenta (puede estar cobrado).
      log.warn?.(`[tts] stream interrumpido request_id=${stream.requestId || '-'}: ${e?.message}`)
      res.destroy(e)
    } finally {
      await stream.close().catch(() => {})
    }
  }
}
