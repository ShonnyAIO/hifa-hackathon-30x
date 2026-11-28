// Autenticación compartida para los endpoints de servidor (/api/tts, /api/llm, /api/brain, /api/embed).
// Soporta Supabase Auth (JWT) y token estático (HIFA_API_TOKEN). En local sin variables configuradas permite acceso local.
import crypto from 'node:crypto'

function safeEqual(a, b) {
  const ba = Buffer.from(String(a))
  const bb = Buffer.from(String(b))
  if (ba.length !== bb.length) return false
  return crypto.timingSafeEqual(ba, bb)
}

export function extractBearer(req) {
  const raw = req.headers?.authorization || req.headers?.Authorization || ''
  const m = String(raw).match(/^Bearer\s+(.+)$/i)
  return m ? m[1].trim() : ''
}

export async function authenticate(req, env = process.env, { fetchImpl = fetch, requireAuth = false } = {}) {
  const supabaseUrl = (env.SUPABASE_URL || '').trim().replace(/\/+$/, '')
  const supabaseAnon = (env.SUPABASE_ANON_KEY || '').trim()
  const staticToken = (env.HIFA_API_TOKEN || '').trim()
  // En Vercel se exige token por defecto (si no, /api/tts y /api/llm serían un proxy abierto que gasta créditos).
  // Solo REQUIRE_AUTH=false lo abre de nuevo.
  const flag = String(env.REQUIRE_AUTH || '').toLowerCase()
  const strictEnv = flag === 'true' || (Boolean(env.VERCEL) && flag !== 'false')
  const token = extractBearer(req)

  // Sin token en la solicitud:
  // - Obligatorio si el endpoint exige cuenta (requireAuth, ej. /api/brain), si HIFA_API_TOKEN está activo o si REQUIRE_AUTH=true.
  // - En caso contrario, permite acceso público/local (p. ej. demo del hackathon aunque Supabase esté configurado para /api/brain).
  if (!token) {
    if (!requireAuth && !staticToken && !strictEnv) {
      return { ok: true, userId: 'local', mode: 'local' }
    }
    if (!supabaseUrl && !staticToken) {
      return { ok: false, status: 401, code: 'auth_not_configured', message: 'Configura Supabase Auth o HIFA_API_TOKEN en el servidor.' }
    }
    return { ok: false, status: 401, code: 'unauthorized', message: 'Inicia sesión en tu cuenta de Hifa (o escribe el código de acceso en "Motor IA") para usar la IA y la voz.' }
  }

  if (staticToken && safeEqual(token, staticToken)) {
    return { ok: true, userId: 'api-token', mode: 'token' }
  }

  if (supabaseUrl && supabaseAnon) {
    try {
      const r = await fetchImpl(`${supabaseUrl}/auth/v1/user`, {
        headers: { apikey: supabaseAnon, Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(5000),
      })
      if (r.ok) {
        const user = await r.json()
        if (user?.id) return { ok: true, userId: user.id, email: user.email || '', mode: 'supabase' }
      }
    } catch {
      return { ok: false, status: 502, code: 'auth_upstream_error', message: 'No se pudo validar la sesión con Supabase.' }
    }
  }

  return { ok: false, status: 401, code: 'unauthorized', message: 'Token inválido o expirado.' }
}
