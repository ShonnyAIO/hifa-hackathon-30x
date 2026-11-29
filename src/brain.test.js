// Autoverificación: node src/brain.test.js
import assert from 'node:assert/strict'
import { search, cosineSimilarity, validateBrain, indicatorStatus, toneWarnings, draftMessage, practicePlan, EMPTY, parseNeeds, mergeNeeds, stripContact, parseDraft, missingQuestions } from './brain.js'

const mems = [
  { id: '1', text: 'El webhook de inventario usa idempotency key en Redis', tags: [], embedding: [1, 0, 0] },
  { id: '2', text: 'Nunca desplegar un viernes sin rollback', tags: ['despliegue'], embedding: [0, 1, 0] },
]
assert.equal(search(mems, '¿Cómo funciona el WEBHOOK de inventario?')[0].id, '1')
assert.equal(search(mems, 'despliegue')[0].id, '2')
assert.deepEqual(search(mems, 'que de la'), [])
assert.equal(cosineSimilarity([1, 0], [1, 0]), 1)
assert.equal(cosineSimilarity([1, 0], [0, 1]), 0)
assert.equal(search(mems, 'pregunta sin palabras clave', 3, [0.1, 0.99, 0])[0].id, '2')

assert.throws(() => validateBrain(null))
assert.throws(() => validateBrain({ profile: { name: '  ' } }))
const b = validateBrain({ profile: { name: 'Ana', style: 'hack' }, memories: [{ text: 'x', type: 'raro' }, { text: '' }], skills: [{ name: 'SQL', level: 99 }] })
assert.equal(b.profile.style, 'directo')
assert.equal(b.memories.length, 1)
assert.equal(b.memories[0].type, 'conocimiento')
assert.equal(b.skills[0].level, 5)
const bp = validateBrain({ skills: [{ name: 'Pitch', plan: { text: ' Semana 1 ', provider: 'Gemini', date: '2026-11-28' } }, { name: 'SQL', plan: { text: '  ' } }] })
assert.deepEqual(bp.skills[0].plan, { text: 'Semana 1', date: '2026-11-28' }) // el proveedor no se guarda
assert.equal(bp.skills[1].plan, undefined)
assert.deepEqual(validateBrain(EMPTY).memories, [])
const bv = validateBrain({
  profile: { name: 'Ana', voiceId: 'voice_123', voiceConsent: true },
  memories: [{ text: 'con vector', embedding: [0.5, -0.5] }],
})
assert.equal(bv.profile.voiceId, 'voice_123')
assert.equal(bv.profile.voiceConsent, true)
assert.deepEqual(bv.memories[0].embedding, [0.5, -0.5])
const bNoConsent = validateBrain({ profile: { name: 'Ana', voiceId: 'voice_123', voiceConsent: false } })
assert.equal(bNoConsent.profile.voiceId, undefined)

assert.equal(indicatorStatus({ direction: 'max', threshold: 3, history: [{ v: 5 }] }), 'alerta')
assert.equal(indicatorStatus({ direction: 'min', threshold: 3, history: [{ v: 5 }] }), 'ok')
assert.equal(indicatorStatus({ direction: 'min', threshold: 3, history: [] }), 'sin-datos')

assert.equal(toneWarnings('No es mi culpa, siempre pasa lo mismo').length, 2)
assert.equal(toneWarnings('El release sale el jueves.').length, 0)
assert.equal(toneWarnings('Es una tecnología revolucionaria, necesito presupuesto').length, 2)
assert.equal(toneWarnings('Redujimos la conciliación a 10 minutos.').length, 0)
assert.match(draftMessage({ audience: 'Dirección', goal: 'Informar un retraso', raw: 'se atrasó', style: 'ejecutivo', name: 'Ana' }), /^Equipo de Dirección:[\s\S]*Nueva fecha y plan[\s\S]*Ana$/)
assert.equal(practicePlan({ name: 'Negociación', kind: 'blanda' }).length, 3)
const bn = validateBrain({ needs: [{ text: ' Validar cifras ', priority: 'urgente', done: true }, { text: '' }] })
assert.equal(bn.needs.length, 1)
assert.equal(bn.needs[0].text, 'Validar cifras')
assert.equal(bn.needs[0].priority, 'media')
assert.equal(bn.needs[0].done, true)
assert.deepEqual(validateBrain({}).needs, [])
const parsed = parseNeeds('Claro:\n[{"text":"Ensayar el pitch","area":"Comunicación","priority":"alta"},{"text":""}]')
assert.equal(parsed.length, 1)
assert.equal(parsed[0].priority, 'alta')
assert.deepEqual(parseNeeds('sin json'), [])
assert.deepEqual(parseNeeds('[roto'), [])
assert.equal(mergeNeeds(bn.needs, parseNeeds('[{"text":"validar  CIFRAS"},{"text":"Nueva"},{"text":"nueva"}]')).length, 2)
assert.equal(stripContact('Escríbeme a ana.p@mail.com o al +58 (412) 555-1234. Lideré 3 equipos.'), 'Escríbeme a [correo] o al [teléfono]. Lideré 3 equipos.')
assert.equal(stripContact('Canguro C.A. 2019 - 2023'), 'Canguro C.A. 2019 - 2023')
assert.equal(stripContact('Perfil: https://www.linkedin.com/in/ana y www.ana.dev'), 'Perfil: [enlace] y [enlace]')
assert.equal(stripContact('Tel: 0414-555-1234'), 'Tel: [teléfono]')
const draft = parseDraft('Aquí está:\n{"profile":{"name":"Ana","role":"Analista","style":"raro"},"skills":[{"name":"SQL","kind":"dura","level":3}],"memories":[{"type":"experiencia","text":"Reduje el cierre a 2 días"},{"type":"x","text":"Sé Odoo"}]}', 'CV')
assert.equal(draft.profile.name, 'Ana')
assert.equal(draft.profile.style, 'directo')
assert.equal(draft.skills[0].level, 3)
assert.equal(parseDraft('{"skills":[{"name":"enseñar a otros","kind":"blanda"}]}', 'CV').skills[0].name, 'Enseñar a otros')
assert.deepEqual(draft.memories.map((x) => [x.type, x.source]), [['experiencia', 'CV'], ['conocimiento', 'CV']])
assert.equal(parseDraft('{"memories":[{"text":"x"}]}', 'Voz').profile, null)
assert.equal(parseDraft('sin json', 'CV'), null)
assert.equal(parseDraft('{roto', 'CV'), null)
assert.deepEqual(missingQuestions(draft.memories).map((q) => q.type), ['anecdota', 'anecdota', 'arrepentimiento', 'arrepentimiento', 'criterio'])
console.log('brain.js OK')
