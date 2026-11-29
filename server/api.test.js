import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { authenticate } from './auth.js'
import { createLlmHandler, llmConfig } from './llm.js'
import { createEmbedHandler } from './embed.js'
import { createBrainStoreHandler } from './brain-store.js'
import { createConnectorsHandler } from './connectors.js'
import { createSessionHandler } from './session.js'

function mockReq(method, body = null, headers = {}) {
  const req = new EventEmitter()
  req.method = method
  req.headers = headers
  req.socket = { remoteAddress: '127.0.0.1' }
  process.nextTick(() => {
    if (body !== null) req.emit('data', Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)))
    req.emit('end')
  })
  return req
}

function mockRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: '',
    setHeader(k, v) { this.headers[k.toLowerCase()] = v },
    end(chunk = '') { this.body += chunk; this._resolve?.() },
    done: null,
  }
  res.done = new Promise((r) => { res._resolve = r })
  return res
}

test('authenticate: modo local sin env, token estático y rechazo sin token', async () => {
  const local = await authenticate({ headers: {} }, {})
  assert.equal(local.ok, true)
  assert.equal(local.mode, 'local')

  const denied = await authenticate({ headers: {} }, { HIFA_API_TOKEN: 'secret-123' })
  assert.equal(denied.ok, false)
  assert.equal(denied.status, 401)

  const ok = await authenticate({ headers: { authorization: 'Bearer secret-123' } }, { HIFA_API_TOKEN: 'secret-123' })
  assert.equal(ok.ok, true)
  assert.equal(ok.mode, 'token')

  // Con Supabase configurado pero sin REQUIRE_AUTH ni HIFA_API_TOKEN: /api/llm permite modo abierto, /api/brain exige token.
  const openWithSupa = await authenticate({ headers: {} }, { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon' })
  assert.equal(openWithSupa.ok, true)
  const brainWithSupa = await authenticate({ headers: {} }, { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon' }, { requireAuth: true })
  assert.equal(brainWithSupa.ok, false)
  assert.equal(brainWithSupa.status, 401)

  // En Vercel se exige token por defecto; REQUIRE_AUTH=false lo abre explícitamente.
  const vercel = await authenticate({ headers: {} }, { VERCEL: '1', SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon' })
  assert.equal(vercel.ok, false)
  assert.equal(vercel.status, 401)
  const vercelOpen = await authenticate({ headers: {} }, { VERCEL: '1', REQUIRE_AUTH: 'false' })
  assert.equal(vercelOpen.ok, true)
})

test('createLlmHandler: GET salud y POST chat con token en servidor', async () => {
  let seenAuth = ''
  const fetchImpl = async (url, opts = {}) => {
    if (url.endsWith('/health')) return new Response(JSON.stringify({ status: 'HEALTHY', active_providers: ['Gemini'] }), { status: 200 })
    seenAuth = opts.headers?.Authorization || ''
    return new Response(JSON.stringify({ provider: 'Gemini', choices: [{ message: { content: 'Respuesta [1]' } }] }), { status: 200 })
  }
  const handler = createLlmHandler({ getConfig: () => ({ url: 'http://proxy.local', token: 'srv-secret' }), fetchImpl })

  const r1 = mockRes()
  await handler(mockReq('GET'), r1)
  assert.equal(r1.statusCode, 200)
  assert.deepEqual(JSON.parse(r1.body), { status: 'ok', serverSide: true }) // sin lista de proveedores

  const r2 = mockRes()
  await handler(mockReq('POST', { messages: [{ role: 'user', content: 'Hola' }] }), r2)
  assert.equal(r2.statusCode, 200)
  assert.equal(seenAuth, 'Bearer srv-secret')
  assert.deepEqual(JSON.parse(r2.body), { text: 'Respuesta [1]', serverSide: true }) // sin nombre del proveedor
})

test('llm: modelo fijado por el servidor y salud compatible con Ollama/vLLM', async () => {
  assert.deepEqual(llmConfig({ LLM_API_URL: 'http://ollama:11434', LLM_MODEL: 'qwen2.5:7b', LLM_TIMEOUT_MS: '120000', SHONNY_PROXY_URL: 'x' }),
    { url: 'http://ollama:11434', token: '', model: 'qwen2.5:7b', timeoutMs: 120000 })
  assert.equal(llmConfig({ SHONNY_PROXY_URL: 'http://p', LLM_TIMEOUT_MS: 'nada' }).timeoutMs, 60000)

  const seen = []
  const fetchImpl = async (url, opts = {}) => {
    seen.push(url)
    if (url.endsWith('/health')) return new Response('not found', { status: 404 })
    if (url.endsWith('/v1/models')) return new Response(JSON.stringify({ data: [{ id: 'qwen2.5:7b' }] }), { status: 200 })
    return new Response(JSON.stringify({ model: JSON.parse(opts.body).model, choices: [{ message: { content: 'hola' } }] }), { status: 200 })
  }
  const handler = createLlmHandler({ getConfig: () => llmConfig({ LLM_API_URL: 'http://ollama:11434', LLM_MODEL: 'qwen2.5:7b' }), fetchImpl })
  const r1 = mockRes()
  await handler(mockReq('GET'), r1)
  assert.deepEqual(JSON.parse(r1.body), { status: 'ok', serverSide: true }) // tampoco expone la lista de modelos
  let sentModel = ''
  const capture = async (url, opts = {}) => { if (opts.body) sentModel = JSON.parse(opts.body).model; return fetchImpl(url, opts) }
  const h2 = createLlmHandler({ getConfig: () => llmConfig({ LLM_API_URL: 'http://ollama:11434', LLM_MODEL: 'qwen2.5:7b' }), fetchImpl: capture })
  const r2 = mockRes()
  await h2(mockReq('POST', { model: 'otro-modelo', messages: [{ role: 'user', content: 'Hola' }] }), r2)
  assert.equal(sentModel, 'qwen2.5:7b') // el navegador no puede cambiar el modelo
  assert.ok(seen.includes('http://ollama:11434/v1/models'))
})

test('createEmbedHandler: éxito y respaldo 501 cuando no está soportado', async () => {
  const okHandler = createEmbedHandler({
    getConfig: () => ({ url: 'http://emb.local', token: 'k' }),
    fetchImpl: async () => new Response(JSON.stringify({ data: [{ embedding: [0.1, 0.2] }] }), { status: 200 }),
  })
  const r1 = mockRes()
  await okHandler(mockReq('POST', { input: ['hola'] }), r1)
  assert.equal(r1.statusCode, 200)
  assert.deepEqual(JSON.parse(r1.body).embeddings, [[0.1, 0.2]])

  const unsupHandler = createEmbedHandler({
    getConfig: () => ({ url: 'http://emb.local' }),
    fetchImpl: async () => new Response('', { status: 404 }),
  })
  const r2 = mockRes()
  await unsupHandler(mockReq('POST', { input: 'hola' }), r2)
  assert.equal(r2.statusCode, 501)
})

test('createBrainStoreHandler: PUT valida cerebro y GET recupera desde Supabase', async () => {
  let saved = null
  const fetchImpl = async (_url, opts = {}) => {
    if (opts.method === 'POST') {
      saved = JSON.parse(opts.body).data
      return new Response(JSON.stringify([{ updated_at: '2026-11-28T00:00:00Z' }]), { status: 200 })
    }
    return new Response(JSON.stringify([{ data: saved, updated_at: '2026-11-28T00:00:00Z' }]), { status: 200 })
  }
  const handler = createBrainStoreHandler({
    getConfig: () => ({ supabaseUrl: 'https://demo.supabase.co', serviceKey: 'srv' }),
    auth: async () => ({ ok: true, userId: 'u-1' }),
    fetchImpl,
  })

  const bad = mockRes()
  await handler(mockReq('PUT', { brain: { profile: { name: '  ' } } }), bad)
  assert.equal(bad.statusCode, 400)

  const put = mockRes()
  await handler(mockReq('PUT', { brain: { profile: { name: 'Ana' }, memories: [{ text: 'Dato real' }] } }), put)
  assert.equal(put.statusCode, 200)

  const get = mockRes()
  await handler(mockReq('GET'), get)
  assert.equal(get.statusCode, 200)
  assert.equal(JSON.parse(get.body).brain.profile.name, 'Ana')
})

test('createBrainStoreHandler: DELETE borra solo el cerebro del usuario autenticado', async () => {
  let call = null
  const handler = createBrainStoreHandler({
    getConfig: () => ({ supabaseUrl: 'https://demo.supabase.co', serviceKey: 'srv' }),
    auth: async () => ({ ok: true, userId: 'u-1' }),
    fetchImpl: async (url, opts = {}) => { call = { url, method: opts.method }; return new Response(null, { status: 204 }) },
  })
  const r = mockRes()
  await handler(mockReq('DELETE'), r)
  assert.equal(r.statusCode, 200)
  assert.deepEqual(call, { url: 'https://demo.supabase.co/rest/v1/brains?user_id=eq.u-1', method: 'DELETE' })

  const denied = createBrainStoreHandler({ getConfig: () => ({ supabaseUrl: 'x', serviceKey: 'y' }), auth: async () => ({ ok: false, status: 401, code: 'unauthorized', message: 'no' }), fetchImpl: async () => assert.fail('no debe borrar') })
  const r2 = mockRes()
  await denied(mockReq('DELETE'), r2)
  assert.equal(r2.statusCode, 401)
})

test('createConnectorsHandler: estado y sincronización de Slack con mock', async () => {
  const handler = createConnectorsHandler({
    getConfig: () => ({ slackToken: 'xoxb-test', googleToken: '' }),
    fetchImpl: async () => new Response(JSON.stringify({ ok: true, messages: [{ ts: '1700000000.000', text: 'Deploy listo en prod' }] }), { status: 200 }),
  })

  const r1 = mockRes()
  await handler(mockReq('GET'), r1)
  assert.deepEqual(JSON.parse(r1.body).connectors, { slack: true, drive: false, gmail: false })

  const r2 = mockRes()
  await handler(mockReq('POST', { source: 'slack', channel: 'C012345' }), r2)
  assert.equal(r2.statusCode, 200)
  assert.equal(JSON.parse(r2.body).memories[0].text, 'Deploy listo en prod')
})

test('createSessionHandler: estado, validación e inicio de sesión con mock de Supabase', async () => {
  const handler = createSessionHandler({
    getConfig: () => ({ supabaseUrl: 'https://demo.supabase.co', supabaseAnon: 'anon-key' }),
    fetchImpl: async () => new Response(JSON.stringify({ access_token: 'jwt-1', refresh_token: 'rt-1', user: { id: 'u1', email: 'ana@hifa.dev' } }), { status: 200 }),
  })

  const r1 = mockRes()
  await handler(mockReq('GET'), r1)
  assert.equal(JSON.parse(r1.body).configured, true)

  const bad = mockRes()
  await handler(mockReq('POST', { action: 'signin', email: 'malo', password: '123' }), bad)
  assert.equal(bad.statusCode, 400)

  const ok = mockRes()
  await handler(mockReq('POST', { action: 'signin', email: 'ana@hifa.dev', password: 'password123' }), ok)
  assert.equal(ok.statusCode, 200)
  assert.equal(JSON.parse(ok.body).access_token, 'jwt-1')
})
