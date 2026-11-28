// Endpoint de sesión de usuario: GET/POST /api/auth → Supabase Auth (GoTrue).
// Mantiene SUPABASE_URL y SUPABASE_ANON_KEY en el servidor sin requerir variables VITE_.

const MAX_BODY = 8 * 1024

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

export function createSessionHandler({ getConfig, fetchImpl = fetch }) {
  return async (req, res) => {
    const cfg = getConfig()
    const base = (cfg?.supabaseUrl || '').trim().replace(/\/+$/, '')
    const anon = (cfg?.supabaseAnon || '').trim()

    if (req.method === 'GET') {
      return sendJson(res, 200, { configured: Boolean(base && anon) })
    }
    if (req.method !== 'POST') {
      return sendJson(res, 405, { error: { code: 'method_not_allowed', message: 'Usa GET o POST.' } }, { Allow: 'GET, POST' })
    }
    if (!base || !anon) {
      return sendJson(res, 503, { error: { code: 'auth_not_configured', message: 'Configura SUPABASE_URL y SUPABASE_ANON_KEY en el servidor.' } })
    }

    let body
    try { body = await readJson(req) } catch {
      return sendJson(res, 400, { error: { code: 'bad_json', message: 'JSON inválido.' } })
    }

    const action = String(body?.action || 'signin').toLowerCase()
    const headers = { apikey: anon, 'Content-Type': 'application/json' }

    if (action === 'refresh') {
      const rt = String(body?.refresh_token || '').trim()
      if (!rt) return sendJson(res, 400, { error: { code: 'invalid_request', message: 'Falta refresh_token.' } })
      try {
        const r = await fetchImpl(`${base}/auth/v1/token?grant_type=refresh_token`, {
          method: 'POST', headers, signal: AbortSignal.timeout(10_000),
          body: JSON.stringify({ refresh_token: rt }),
        })
        const d = await r.json().catch(() => ({}))
        if (!r.ok || !d.access_token) return sendJson(res, 401, { error: { code: 'session_expired', message: 'Tu sesión expiró. Inicia sesión de nuevo.' } })
        return sendJson(res, 200, {
          access_token: d.access_token,
          refresh_token: d.refresh_token || rt,
          user: { id: d.user?.id || '', email: d.user?.email || '' },
        })
      } catch {
        return sendJson(res, 502, { error: { code: 'upstream_error', message: 'No se pudo renovar la sesión con Supabase.' } })
      }
    }

    const email = String(body?.email || '').trim().toLowerCase()
    const password = String(body?.password || '')
    if (!email || !email.includes('@')) return sendJson(res, 400, { error: { code: 'invalid_email', message: 'Ingresa un correo electrónico válido.' } })
    if (password.length < 6) return sendJson(res, 400, { error: { code: 'weak_password', message: 'La contraseña debe tener al menos 6 caracteres.' } })

    const endpoint = action === 'signup'
      ? `${base}/auth/v1/signup`
      : `${base}/auth/v1/token?grant_type=password`

    try {
      const r = await fetchImpl(endpoint, {
        method: 'POST', headers, signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({ email, password }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) {
        const rawMsg = d.error_description || d.msg || d.message || 'Credenciales inválidas.'
        const msg = /invalid login/i.test(rawMsg) ? 'Correo o contraseña incorrectos.'
          : /already registered/i.test(rawMsg) ? 'Ese correo ya tiene cuenta. Inicia sesión.'
          : /email not confirmed/i.test(rawMsg) ? 'Confirma tu correo electrónico antes de iniciar sesión.'
          : rawMsg
        return sendJson(res, r.status === 400 ? 401 : r.status, { error: { code: 'auth_failed', message: msg } })
      }
      if (!d.access_token) {
        return sendJson(res, 200, {
          needsEmailConfirmation: true,
          user: { id: d.id || d.user?.id || '', email: d.email || d.user?.email || email },
        })
      }
      return sendJson(res, 200, {
        access_token: d.access_token,
        refresh_token: d.refresh_token || '',
        user: { id: d.user?.id || '', email: d.user?.email || email },
      })
    } catch {
      return sendJson(res, 502, { error: { code: 'upstream_error', message: 'No se pudo conectar con Supabase Auth.' } })
    }
  }
}
