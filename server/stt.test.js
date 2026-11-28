import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { APIError } from 'buildsol'
import { createSttHandler } from './stt.js'

function req(body, headers = {}, method = 'POST') {
  const r = new EventEmitter()
  Object.assign(r, { method, headers, socket: { remoteAddress: '127.0.0.1' } })
  process.nextTick(() => { if (body) r.emit('data', body); r.emit('end') })
  return r
}
function res() {
  const r = { statusCode: 200, headers: {}, body: '', setHeader(k, v) { this.headers[k.toLowerCase()] = v }, end(c = '') { this.body += c } }
  return r
}
const audio = Buffer.alloc(4000, 1)
const log = { warn() {}, error() {} }

test('stt: transcribe audio webm con idioma español e idempotencia', async () => {
  let seen
  const sol = { transcriptions: { create: async (p, o) => { seen = { p, o }; return { text: ' Hola, soy Ana. ' } } } }
  const r = res()
  await createSttHandler({ getSol: () => sol, log })(req(audio, { 'content-type': 'audio/webm;codecs=opus', 'idempotency-key': 'nota-12345678' }), r)
  assert.equal(r.statusCode, 200)
  assert.deepEqual(JSON.parse(r.body), { text: 'Hola, soy Ana.' })
  assert.equal(seen.p.language, 'es')
  assert.equal(seen.p.file.filename, 'nota.webm')
  assert.equal(seen.p.file.data.length, audio.length)
  assert.equal(seen.o.idempotencyKey, 'nota-12345678')
})

test('stt: rechaza sin auth, formato desconocido, audio vacío y falta de clave', async () => {
  const sol = { transcriptions: { create: async () => assert.fail('no debe llamar a Sol') } }
  const cases = [
    [{ auth: async () => ({ ok: false, status: 401, code: 'unauthorized', message: 'x' }) }, audio, 'audio/webm', 401],
    [{}, audio, 'text/plain', 415],
    [{}, Buffer.alloc(10), 'audio/webm', 400],
    [{ getSol: () => null }, audio, 'audio/webm', 503],
  ]
  for (const [opts, body, type, status] of cases) {
    const r = res()
    await createSttHandler({ getSol: () => sol, log, ...opts })(req(body, { 'content-type': type }), r)
    assert.equal(r.statusCode, status, `${type} → ${status}`)
  }
  const r = res()
  await createSttHandler({ getSol: () => sol, log })(req(null, {}, 'GET'), r)
  assert.equal(r.statusCode, 405)
})

test('stt: una nota sin voz explica cómo revisar el micrófono', async () => {
  const sol = { transcriptions: { create: async () => { throw new APIError('sin voz', 422, 'no_speech', null, 'req_1') } } }
  const r = res()
  await createSttHandler({ getSol: () => sol, log })(req(audio, { 'content-type': 'audio/webm' }), r)
  assert.equal(r.statusCode, 422)
  assert.match(JSON.parse(r.body).error.message, /micrófono/)
})

test('stt: mapea el error de saldo de Sol sin filtrar detalles', async () => {
  const sol = { transcriptions: { create: async () => { throw new APIError('saldo', 402, 'insufficient_balance', null, 'req_9') } } }
  const r = res()
  await createSttHandler({ getSol: () => sol, log })(req(audio, { 'content-type': 'audio/webm' }), r)
  assert.equal(r.statusCode, 402)
  assert.match(JSON.parse(r.body).error.message, /transcripción/)
})
