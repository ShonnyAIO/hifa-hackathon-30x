// Conectores de fuentes reales (Slack, Google Drive, Gmail) en el servidor.
// Los tokens OAuth/Bot viven solo en variables de entorno del servidor o se envían por sesión autenticada.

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
    const parts = []
    req.on('data', (c) => parts.push(c))
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(parts).toString('utf8') || '{}')) } catch { reject(new Error('bad_json')) }
    })
    req.on('error', reject)
  })
}

async function fetchSlack({ token, channel, limit = 10, fetchImpl }) {
  if (!token) return { error: 'Falta SLACK_BOT_TOKEN en el servidor.', status: 503 }
  if (!channel || !/^[A-Z0-9]{4,20}$/i.test(channel)) return { error: 'Indica un channel ID de Slack válido (ej. C01234567).', status: 400 }
  const r = await fetchImpl(`https://slack.com/api/conversations.history?channel=${encodeURIComponent(channel)}&limit=${Math.min(25, Math.max(1, limit))}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10_000),
  })
  const d = await r.json()
  if (!d.ok) return { error: `Slack respondió: ${d.error || r.status}`, status: 502 }
  const memories = (d.messages || [])
    .filter((m) => m.text && !m.subtype)
    .map((m) => ({
      id: `slack-${m.ts}`,
      type: 'experiencia',
      text: String(m.text).slice(0, 1500),
      tags: ['slack', channel.toLowerCase()],
      source: `Slack #${channel}`,
      date: new Date(Number(m.ts) * 1000).toISOString(),
    }))
  return { memories }
}

async function fetchDrive({ token, limit = 10, fetchImpl }) {
  if (!token) return { error: 'Falta GOOGLE_ACCESS_TOKEN en el servidor.', status: 503 }
  const q = encodeURIComponent("trashed = false and (mimeType = 'application/vnd.google-apps.document' or mimeType = 'application/pdf')")
  const r = await fetchImpl(`https://www.googleapis.com/drive/v3/files?q=${q}&pageSize=${Math.min(20, Math.max(1, limit))}&fields=files(id,name,modifiedTime,webViewLink)`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10_000),
  })
  if (!r.ok) return { error: `Google Drive respondió ${r.status}.`, status: 502 }
  const d = await r.json()
  const memories = (d.files || []).map((f) => ({
    id: `drive-${f.id}`,
    type: 'conocimiento',
    text: `Documento en Google Drive: ${f.name}`,
    tags: ['drive', 'documento'],
    source: f.webViewLink || 'Google Drive',
    date: f.modifiedTime || new Date().toISOString(),
  }))
  return { memories }
}

async function fetchGmail({ token, limit = 10, fetchImpl }) {
  if (!token) return { error: 'Falta GOOGLE_ACCESS_TOKEN en el servidor.', status: 503 }
  const listRes = await fetchImpl(`https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${Math.min(15, Math.max(1, limit))}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10_000),
  })
  if (!listRes.ok) return { error: `Gmail respondió ${listRes.status}.`, status: 502 }
  const list = await listRes.json()
  const memories = []
  for (const item of (list.messages || []).slice(0, 8)) {
    const mr = await fetchImpl(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${item.id}?format=metadata&metadataHeaders=Subject`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(8_000),
    })
    if (!mr.ok) continue
    const msg = await mr.json()
    const subject = msg.payload?.headers?.find((h) => h.name === 'Subject')?.value || 'Correo'
    if (msg.snippet) {
      memories.push({
        id: `gmail-${msg.id}`,
        type: 'experiencia',
        text: `${subject}: ${msg.snippet}`.slice(0, 1500),
        tags: ['gmail'],
        source: 'Gmail',
        date: msg.internalDate ? new Date(Number(msg.internalDate)).toISOString() : new Date().toISOString(),
      })
    }
  }
  return { memories }
}

export function createConnectorsHandler({ getConfig, auth = async () => ({ ok: true, userId: 'local' }), fetchImpl = fetch }) {
  return async (req, res) => {
    const cfg = getConfig()
    if (req.method === 'GET') {
      return sendJson(res, 200, {
        connectors: {
          slack: Boolean(cfg.slackToken),
          drive: Boolean(cfg.googleToken),
          gmail: Boolean(cfg.googleToken),
        },
      })
    }
    if (req.method !== 'POST') return sendJson(res, 405, { error: { code: 'method_not_allowed', message: 'Usa GET o POST.' } }, { Allow: 'GET, POST' })

    const identity = await auth(req)
    if (!identity.ok) return sendJson(res, identity.status || 401, { error: { code: identity.code, message: identity.message } })

    let body
    try { body = await readJson(req) } catch {
      return sendJson(res, 400, { error: { code: 'bad_json', message: 'JSON inválido.' } })
    }

    const source = String(body?.source || '').toLowerCase()
    const limit = Number(body?.limit) || 10
    let out
    if (source === 'slack') out = await fetchSlack({ token: cfg.slackToken, channel: body?.channel, limit, fetchImpl })
    else if (source === 'drive') out = await fetchDrive({ token: cfg.googleToken, limit, fetchImpl })
    else if (source === 'gmail') out = await fetchGmail({ token: cfg.googleToken, limit, fetchImpl })
    else return sendJson(res, 400, { error: { code: 'invalid_source', message: 'Fuente inválida: usa slack, drive o gmail.' } })

    if (out.error) return sendJson(res, out.status || 502, { error: { code: 'connector_error', message: out.error } })
    return sendJson(res, 200, { source, count: out.memories.length, memories: out.memories })
  }
}
