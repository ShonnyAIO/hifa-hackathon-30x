// Voz a texto: POST /api/stt con el audio crudo (Content-Type audio/webm, audio/wav…) → Sol transcriptions → { text }.
// Lo usan las notas de voz del registro y el modo Conversar. SOL_API_KEY vive solo aquí.
import { APIError, AbortError, TimeoutError } from 'buildsol'
import { createRateLimiter } from './tts.js'

const MAX_AUDIO = 4 * 1024 * 1024 // por debajo del límite de 4,5 MB de Vercel; Sol acepta hasta 5 min y 25 MB
const TYPES = { 'audio/webm': 'webm', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/flac': 'flac' }

const sendJson = (res, status, data, extra = {}) => {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  for (const [k, v] of Object.entries(extra)) res.setHeader(k, v)
  res.end(JSON.stringify(data))
}
const fail = (res, status, code, message, extra) => sendJson(res, status, { error: { code, message } }, extra)

function readAudio(req) {
  if (Buffer.isBuffer(req.body)) return Promise.resolve(req.body)
  return new Promise((resolve, reject) => {
    let size = 0
    const parts = []
    req.on('data', (c) => {
      size += c.length
      if (size > MAX_AUDIO) { reject(Object.assign(new Error('too_large'), { code: 'too_large' })); req.destroy(); return }
      parts.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(parts)))
    req.on('error', reject)
  })
}

const MESSAGES = {
  401: 'La clave SOL_API_KEY es inválida, está deshabilitada o expiró.',
  402: 'Saldo de transcripción insuficiente en Sol (se cobra aparte de la voz).',
  403: 'La clave de Sol no tiene permiso para transcribir.',
  413: 'La nota de voz es demasiado larga (máximo 5 minutos).',
  415: 'Sol no acepta ese formato de audio.',
  422: 'No se detectó voz en la grabación. Revisa en Chrome que el micrófono correcto esté activo y habla cerca de él.',
  429: 'Sol está limitando las solicitudes; intenta en unos segundos.',
}

// Un minuto de audio webm/opus pesa ~0,25 MB: 40 MB por minuto y cliente es un techo holgado.
export function createSttHandler({ getSol, auth = async () => ({ ok: true }), limiter = createRateLimiter({ maxRequests: 15, maxChars: 40 * 1024 * 1024 }), log = console }) {
  return async (req, res) => {
    if (req.method !== 'POST') return fail(res, 405, 'method_not_allowed', 'Usa POST.', { Allow: 'POST' })
    const id = await auth(req)
    if (!id.ok) return fail(res, id.status || 401, id.code, id.message)

    const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase()
    const ext = TYPES[type]
    if (!ext) return fail(res, 415, 'unsupported_media_type', 'Envía el audio como WAV, MP3, M4A, FLAC o WebM.')

    let audio
    try { audio = await readAudio(req) } catch (e) {
      return e.code === 'too_large' ? fail(res, 413, 'too_large', 'La nota de voz supera 4 MB; graba una más corta.') : fail(res, 400, 'bad_body', 'No se pudo leer el audio.')
    }
    if (audio.length < 1000) return fail(res, 400, 'empty_audio', 'No se escuchó nada; mantén el botón mientras hablas.')

    const sol = getSol()
    if (!sol) return fail(res, 503, 'missing_key', 'Falta SOL_API_KEY en el servidor. Agrégala en .env.local y reinicia npm run dev.')

    const limit = limiter(id.userId || req.socket?.remoteAddress || 'local', audio.length)
    if (!limit.ok) return fail(res, 429, 'rate_limited', 'Demasiadas notas de voz; espera un momento.', { 'Retry-After': String(limit.retryAfter) })

    // La clave de idempotencia evita un doble cobro si el cliente reenvía la misma nota.
    const key = String(req.headers['idempotency-key'] || '')
    try {
      const t = await sol.transcriptions.create(
        { file: { data: new Uint8Array(audio), filename: `nota.${ext}`, contentType: type }, model: 'sol-transcribe-v1', language: 'es', transcription_style: 'clean' },
        { timeoutMs: 60_000, ...(/^[\w-]{8,100}$/.test(key) ? { idempotencyKey: key } : {}) },
      )
      return sendJson(res, 200, { text: String(t.text || '').trim() })
    } catch (e) {
      if (e instanceof APIError) {
        const status = e.status && e.status >= 400 ? e.status : 502
        log.warn?.(`[stt] Sol ${status} ${e.code || ''} request_id=${e.requestId || '-'}`)
        const message = e.code === 'no_speech' ? MESSAGES[422] : MESSAGES[status] || (status >= 500 ? 'Sol tuvo un problema temporal; intenta de nuevo.' : 'Sol no pudo transcribir el audio.')
        return fail(res, status >= 500 ? 502 : status, e.code || 'sol_error', message)
      }
      if (e instanceof AbortError) return
      if (e instanceof TimeoutError) return fail(res, 504, 'timeout', 'Sol tardó demasiado en transcribir.')
      log.error?.('[stt] error de conexión con Sol:', e?.message)
      return fail(res, 502, 'connection_error', 'No hay conexión con Sol.')
    }
  }
}
