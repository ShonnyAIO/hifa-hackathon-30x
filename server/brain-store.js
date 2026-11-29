// Persistencia del cerebro por cuenta de usuario: GET / PUT /api/brain → Supabase PostgREST.
// Valida cada cerebro con validateBrain antes de guardarlo.
import { validateBrain } from '../src/brain.js'

const MAX_BODY = 2 * 1024 * 1024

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

export function createBrainStoreHandler({ getConfig, auth, fetchImpl = fetch }) {
  return async (req, res) => {
    if (!['GET', 'PUT', 'DELETE'].includes(req.method)) {
      return sendJson(res, 405, { error: { code: 'method_not_allowed', message: 'Usa GET, PUT o DELETE.' } }, { Allow: 'GET, PUT, DELETE' })
    }

    const identity = await auth(req)
    if (!identity.ok) return sendJson(res, identity.status || 401, { error: { code: identity.code, message: identity.message } })

    const cfg = getConfig()
    if (!cfg?.supabaseUrl || !cfg?.serviceKey) {
      return sendJson(res, 503, { error: { code: 'db_not_configured', message: 'Configura SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en el servidor.' } })
    }

    const base = `${cfg.supabaseUrl.replace(/\/+$/, '')}/rest/v1/brains`
    const headers = {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${cfg.serviceKey}`,
      'Content-Type': 'application/json',
    }

    // Derecho a borrar: elimina el cerebro de la cuenta autenticada (y solo el suyo).
    if (req.method === 'DELETE') {
      try {
        const r = await fetchImpl(`${base}?user_id=eq.${encodeURIComponent(identity.userId)}`, { method: 'DELETE', headers, signal: AbortSignal.timeout(10_000) })
        if (!r.ok) return sendJson(res, 502, { error: { code: 'db_error', message: `No se pudo borrar el cerebro (${r.status}).` } })
        return sendJson(res, 200, { ok: true, deleted: true })
      } catch {
        return sendJson(res, 502, { error: { code: 'db_connection_error', message: 'No se pudo borrar el cerebro de la base de datos.' } })
      }
    }

    if (req.method === 'GET') {
      try {
        const r = await fetchImpl(`${base}?user_id=eq.${encodeURIComponent(identity.userId)}&select=data,updated_at`, { headers, signal: AbortSignal.timeout(10_000) })
        if (!r.ok) return sendJson(res, 502, { error: { code: 'db_error', message: `Base de datos respondió ${r.status}.` } })
        const rows = await r.json()
        const row = rows?.[0]
        return sendJson(res, 200, { brain: row?.data ? validateBrain(row.data) : null, updatedAt: row?.updated_at || null })
      } catch {
        return sendJson(res, 502, { error: { code: 'db_connection_error', message: 'No se pudo leer el cerebro desde la base de datos.' } })
      }
    }

    let body
    try { body = await readJson(req) } catch (e) {
      return e.code === 'too_large'
        ? sendJson(res, 413, { error: { code: 'too_large', message: 'El cerebro supera 2 MB.' } })
        : sendJson(res, 400, { error: { code: 'bad_json', message: 'JSON inválido.' } })
    }

    let clean
    try { clean = validateBrain(body?.brain ?? body) } catch (e) {
      return sendJson(res, 400, { error: { code: 'invalid_brain', message: e.message } })
    }

    try {
      const r = await fetchImpl(base, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=representation' },
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({ user_id: identity.userId, data: clean, updated_at: new Date().toISOString() }),
      })
      if (!r.ok) return sendJson(res, 502, { error: { code: 'db_error', message: `Error guardando en base de datos (${r.status}).` } })
      const saved = await r.json()
      return sendJson(res, 200, { ok: true, updatedAt: saved?.[0]?.updated_at || new Date().toISOString() })
    } catch {
      return sendJson(res, 502, { error: { code: 'db_connection_error', message: 'No se pudo guardar el cerebro en la base de datos.' } })
    }
  }
}
