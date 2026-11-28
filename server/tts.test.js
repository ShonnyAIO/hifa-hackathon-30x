// Pruebas con mocks (no llaman a Sol): node --test server/
import { test } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { APIError } from 'buildsol'
import { createTtsHandler, createRateLimiter, validate } from './tts.js'
import { splitText, toSpeech } from '../src/tts-text.js'

const fakeStream = (chunks, { failAfter } = {}) => ({
  headers: new Headers({ 'content-type': 'audio/mpeg', 'x-request-id': 'req_123', 'x-characters': '5' }),
  requestId: 'req_123',
  closed: false,
  async *[Symbol.asyncIterator]() {
    for (const [i, c] of chunks.entries()) {
      if (failAfter === i) throw new Error('stream cortado')
      yield c
    }
  },
  async close() { this.closed = true },
})

async function serve(handler, fn) {
  const server = http.createServer(handler)
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const url = `http://127.0.0.1:${server.address().port}/api/tts`
  try { return await fn(url) } finally { server.close() }
}
const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
const quiet = { warn() {}, error() {} }

test('splitText divide por frases sin perder texto y respeta el límite', () => {
  const s = 'Hola mundo. ¿Cómo estás? Muy bien.'
  assert.deepEqual(splitText(s, 3000), [s])
  const parts = splitText(s, 15)
  assert.ok(parts.every((p) => [...p].length <= 15))
  assert.equal(parts.join(' '), s)
  const long = 'palabra '.repeat(1000).trim() // 7999 caracteres sin puntos
  const lp = splitText(long, 3000)
  assert.ok(lp.length === 3 && lp.every((p) => [...p].length <= 3000))
  assert.equal(lp.join(' '), long)
})

test('toSpeech quita citas, marcadores y markdown', () => {
  assert.equal(toSpeech('**Sí** [1], entrega el [fecha].'), 'Sí , entrega el .')
})

test('validate exige texto, límite y rangos', () => {
  assert.ok(validate({}).error)
  assert.ok(validate({ text: '   ' }).error)
  assert.ok(validate({ text: 'á'.repeat(3001) }).error)
  assert.ok(validate({ text: 'hola', speed: 3 }).error)
  assert.ok(validate({ text: 'hola', voice_id: 'x y' }).error)
  assert.deepEqual(validate({ text: ' hola ', speed: 1.2 }).params, { text: 'hola', output_format: 'mp3', speed: 1.2 })
})

test('rate limiter corta por solicitudes y por caracteres, y se reinicia', () => {
  let t = 0
  const lim = createRateLimiter({ windowMs: 1000, maxRequests: 2, maxChars: 100, now: () => t })
  assert.ok(lim('a', 10).ok); assert.ok(lim('a', 10).ok)
  assert.equal(lim('a', 10).ok, false)
  assert.ok(lim('b', 100).ok); assert.equal(lim('b', 1).ok, false)
  t = 1001
  assert.ok(lim('a', 10).ok)
})

test('éxito: reenvía audio binario, Content-Type y X-Request-Id', async () => {
  let sent
  const stream = fakeStream([new Uint8Array([1, 2]), new Uint8Array([3])])
  const sol = { speech: { stream: async (p) => { sent = p; return stream } } }
  await serve(createTtsHandler({ getSol: () => sol, log: quiet }), async (url) => {
    const r = await post(url, { text: 'Hola.' })
    assert.equal(r.status, 200)
    assert.equal(r.headers.get('content-type'), 'audio/mpeg')
    assert.equal(r.headers.get('x-request-id'), 'req_123')
    assert.deepEqual([...new Uint8Array(await r.arrayBuffer())], [1, 2, 3])
  })
  assert.deepEqual(sent, { text: 'Hola.', output_format: 'mp3', speed: 1 })
  assert.ok(stream.closed)
})

test('sin SOL_API_KEY responde 503 missing_key sin llamar a Sol', async () => {
  await serve(createTtsHandler({ getSol: () => null, log: quiet }), async (url) => {
    const r = await post(url, { text: 'Hola.' })
    assert.equal(r.status, 503)
    assert.equal((await r.json()).error.code, 'missing_key')
  })
})

test('errores: 405, 400 y JSON de Sol mapeado (402) sin filtrar detalles', async () => {
  const sol = { speech: { stream: async () => { throw new APIError('saldo', 402, 'insufficient_balance', null, 'req_9') } } }
  await serve(createTtsHandler({ getSol: () => sol, log: quiet }), async (url) => {
    assert.equal((await fetch(url)).status, 405)
    assert.equal((await post(url, { text: '' })).status, 400)
    const r = await post(url, { text: 'Hola.' })
    assert.equal(r.status, 402)
    const j = await r.json()
    assert.equal(j.error.code, 'insufficient_balance')
    assert.match(j.error.message, /Saldo/)
  })
})

test('429 propio con Retry-After al exceder el límite', async () => {
  const sol = { speech: { stream: async () => fakeStream([new Uint8Array([1])]) } }
  const limiter = createRateLimiter({ maxRequests: 1 })
  await serve(createTtsHandler({ getSol: () => sol, limiter, log: quiet }), async (url) => {
    assert.equal((await post(url, { text: 'a' })).status, 200)
    const r = await post(url, { text: 'b' })
    assert.equal(r.status, 429)
    assert.ok(Number(r.headers.get('retry-after')) > 0)
  })
})

test('stream interrumpido tras el primer audio corta la respuesta (sin reintento)', async () => {
  let calls = 0
  const sol = { speech: { stream: async () => { calls++; return fakeStream([new Uint8Array([1]), new Uint8Array([2])], { failAfter: 1 }) } } }
  await serve(createTtsHandler({ getSol: () => sol, log: quiet }), async (url) => {
    // El cliente nunca recibe un audio completo: falla la conexión o la lectura del cuerpo.
    await assert.rejects(post(url, { text: 'Hola.' }).then((r) => r.arrayBuffer()))
  })
  assert.equal(calls, 1)
})
