// Lógica pura del "Mi Cerebro" real: sin React, para poder probarla con node.

export const STORAGE_KEY = 'mycelium.brain.v1'

export const MEMORY_TYPES = {
  conocimiento: { label: 'Conocimiento', tone: 'mint' },
  experiencia: { label: 'Experiencia', tone: 'neural' },
  anecdota: { label: 'Anécdota', tone: 'amber' },
  arrepentimiento: { label: 'Arrepentimiento', tone: 'red' },
  criterio: { label: 'Criterio', tone: 'zinc' },
  tendencia: { label: 'Tendencia', tone: 'neural' },
}

export const INTERVIEW = [
  { id: 'conocimiento-1', type: 'conocimiento', q: '¿Qué sabes hacer que casi nadie más en tu equipo domina?' },
  { id: 'experiencia-1', type: 'experiencia', q: '¿Qué logro tuvo mayor impacto medible y cómo lo mediste (antes vs. después)?' },
  { id: 'anecdota-1', type: 'anecdota', q: 'Anécdota real 1: ¿cuál fue el incendio más grave que apagaste y cómo lo resolviste?' },
  { id: 'anecdota-2', type: 'anecdota', q: 'Anécdota real 2: cuenta una situación difícil con un cliente, directivo o equipo y cómo la sacaste adelante.' },
  { id: 'arrepentimiento-1', type: 'arrepentimiento', q: 'Aprendizaje duro 1: ¿qué decisión técnica o de negocio no volverías a tomar y por qué?' },
  { id: 'arrepentimiento-2', type: 'arrepentimiento', q: 'Aprendizaje duro 2: ¿qué error de comunicación o liderazgo te costó caro y qué cambiaste después?' },
  { id: 'criterio-1', type: 'criterio', q: '¿Qué tiene que pasar para que alguien te interrumpa o para decidir qué construir?' },
]

export const EMPTY = { version: 1, profile: null, memories: [], skills: [], indicators: [], practice: [], needs: [] }

export const PRIORITIES = ['alta', 'media', 'baja']

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

const STOP = new Set('que los las del con por para una uno como mas pero sus este esta esto ese esa son fue ser hay tiene tengo cual cuando donde quien muy sin sobre entre desde hasta tambien porque the and for with'.split(' '))
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
export const tokens = (s) => [...new Set(norm(s).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w)))]

// Similitud coseno para búsqueda semántica (embeddings).
export function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || !a.length || a.length !== b.length) return 0
  let dot = 0, na = 0, nb = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    na += a[i] * a[i]
    nb += b[i] * b[i]
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb)
  return denom ? dot / denom : 0
}

// Recuperación híbrida: usa similitud semántica (embeddings) cuando existen, con respaldo léxico.
export function search(memories, q, n = 3, queryEmbedding = null) {
  const qt = new Set(tokens(q))
  const hasVec = Array.isArray(queryEmbedding) && queryEmbedding.length > 0
  if (!qt.size && !hasVec) return []
  return memories
    .map((m) => {
      const lex = qt.size ? tokens(`${m.text} ${(m.tags || []).join(' ')}`).filter((t) => qt.has(t)).length : 0
      const sem = hasVec && Array.isArray(m.embedding) && m.embedding.length === queryEmbedding.length
        ? Math.max(0, cosineSimilarity(queryEmbedding, m.embedding))
        : 0
      const score = sem > 0 ? sem * 10 + lex * 0.5 : lex
      return { m, score }
    })
    .filter((x) => x.score > 0.15)
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map((x) => x.m)
}

const str = (v, max = 5000) => String(v ?? '').slice(0, max)
const num = (v, lo, hi, d) => { const x = Number(v); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d }
const arr = (v, max) => (Array.isArray(v) ? v.slice(0, max) : [])
const vec = (v) => {
  if (!Array.isArray(v) || !v.length || v.length > 3072) return undefined
  const out = v.map(Number)
  return out.every(Number.isFinite) ? out : undefined
}

// Valida y limpia un cerebro importado (archivo o localStorage). Lanza error si no tiene forma de cerebro.
export function validateBrain(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('El archivo no es un cerebro de Hifa.')
  const p = raw.profile
  if (p && (typeof p !== 'object' || !str(p.name).trim())) throw new Error('El perfil necesita al menos un nombre.')
  return {
    version: 1,
    profile: p ? {
      name: str(p.name, 80).trim(), role: str(p.role, 80), area: str(p.area, 80),
      style: ['directo', 'ejecutivo', 'mentor'].includes(p.style) ? p.style : 'directo',
      interests: arr(p.interests, 20).map((x) => str(x, 40).trim()).filter(Boolean),
      ...(p.voiceConsent === true && typeof p.voiceId === 'string' && /^[\w-]{1,100}$/.test(p.voiceId)
        ? { voiceId: p.voiceId, voiceConsent: true }
        : {}),
    } : null,
    memories: arr(raw.memories, 2000).filter((m) => m && str(m.text).trim()).map((m) => {
      const emb = vec(m.embedding)
      return {
        id: str(m.id, 40) || uid(), type: MEMORY_TYPES[m.type] ? m.type : 'conocimiento',
        text: str(m.text).trim(), tags: arr(m.tags, 10).map((t) => str(t, 30)), date: str(m.date, 30) || new Date().toISOString(),
        source: m.source ? str(m.source, 300) : undefined,
        ...(emb ? { embedding: emb } : {}),
      }
    }),
    skills: arr(raw.skills, 50).filter((s) => s && str(s.name).trim()).map((s) => ({
      id: str(s.id, 40) || uid(), name: str(s.name, 60).trim(), kind: s.kind === 'blanda' ? 'blanda' : 'dura',
      level: num(s.level, 1, 5, 2), target: num(s.target, 1, 5, 4),
      plan: s.plan && str(s.plan.text).trim() ? { text: str(s.plan.text, 8000).trim(), date: str(s.plan.date, 30) } : undefined,
    })),
    indicators: arr(raw.indicators, 50).filter((i) => i && str(i.name).trim()).map((i) => ({
      id: str(i.id, 40) || uid(), name: str(i.name, 60).trim(), unit: str(i.unit, 12),
      threshold: num(i.threshold, -1e9, 1e9, 0), direction: i.direction === 'min' ? 'min' : 'max',
      history: arr(i.history, 200).map((h) => ({ t: str(h?.t, 30), v: num(h?.v, -1e9, 1e9, 0) })),
    })),
    practice: arr(raw.practice, 1000).filter((x) => x && x.skillId).map((x) => ({ skillId: str(x.skillId, 40), note: str(x.note, 300), date: str(x.date, 30) })),
    needs: arr(raw.needs, 200).filter((n) => n && str(n.text).trim()).map(cleanNeed),
  }
}

function cleanNeed(n) {
  return {
    id: str(n.id, 40) || uid(), text: str(n.text, 240).trim(), area: str(n.area, 40).trim(),
    priority: PRIORITIES.includes(n.priority) ? n.priority : 'media', done: n.done === true,
    date: str(n.date, 30) || new Date().toISOString(), ...(n.source ? { source: str(n.source, 80) } : {}),
  }
}

// La IA devuelve las necesidades como JSON; aquí se toma el primer arreglo que aparezca y se limpia.
export function parseNeeds(text) {
  const m = String(text || '').match(/\[[\s\S]*\]/)
  if (!m) return []
  try { return arr(JSON.parse(m[0]), 10).filter((n) => n && str(n.text).trim()).map(cleanNeed) } catch { return [] }
}

// Agrega sin duplicar (mismo texto, sin importar mayúsculas ni espacios).
export function mergeNeeds(current, incoming) {
  const key = (n) => n.text.toLowerCase().replace(/\s+/g, ' ').trim()
  const seen = new Set(current.map(key))
  return [...current, ...incoming.filter((n) => !seen.has(key(n)) && seen.add(key(n)))]
}

// Quita correos, enlaces y teléfonos antes de mandar un CV o una nota a la IA: el Clon no los necesita.
export const stripContact = (t) => String(t || '')
  .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[correo]')
  .replace(/\b(?:https?:\/\/|www\.)\S+/gi, '[enlace]')
  .replace(/\+?\d[\d\s().-]{7,}\d/g, (s) => (s.replace(/\D/g, '').length >= 10 ? '[teléfono]' : s)) // 10+ dígitos: no confunde rangos de años

// La IA devuelve un borrador del cerebro en JSON; pasa por validateBrain como cualquier importación.
export function parseDraft(text, source) {
  const m = String(text || '').match(/\{[\s\S]*\}/)
  if (!m) return null
  let raw
  try { raw = JSON.parse(m[0]) } catch { return null }
  if (!raw || typeof raw !== 'object') return null
  const b = validateBrain({ ...raw, profile: raw.profile?.name ? raw.profile : null })
  const cap = (t) => t.charAt(0).toLocaleUpperCase('es') + t.slice(1)
  return { profile: b.profile, skills: b.skills.slice(0, 15).map((s) => ({ ...s, name: cap(s.name) })), memories: b.memories.slice(0, 30).map((x) => ({ ...x, source })) }
}

// Preguntas de la entrevista cuyo tipo de memoria todavía no aparece en el cerebro.
export const missingQuestions = (memories) => INTERVIEW.filter((q) => !memories.some((m) => m.type === q.type))

// "max": alerta si el valor supera el umbral (p. ej. incidentes). "min": alerta si cae por debajo (p. ej. NPS).
export function indicatorStatus(ind) {
  const last = ind.history.at(-1)
  if (!last) return 'sin-datos'
  return (ind.direction === 'max' ? last.v > ind.threshold : last.v < ind.threshold) ? 'alerta' : 'ok'
}

const DEFENSIVE = [
  [/\b(no es mi culpa|no fue mi culpa|culpa de)\b/i, 'Evita buscar culpables; nombra la causa y la solución.'],
  [/\b(siempre|nunca|todo el mundo|nadie)\b/i, 'Generalizaciones ("siempre", "nunca") suenan a reproche; usa hechos concretos.'],
  [/\b(obviamente|como ya dije|como ya sabes)\b/i, 'Frases como "obviamente" o "como ya dije" suenan condescendientes.'],
  [/\b(urgente|ya mismo|asap)\b/i, 'Si es urgente, explica el impacto y la fecha límite en vez de presionar.'],
  [/!{2,}|[A-ZÁÉÍÓÚ]{6,}/, 'Mayúsculas o varios signos de exclamación se leen como gritos.'],
  // "Humo": promesas sin evidencia que restan credibilidad ante gerentes e inversionistas.
  [/\b(revolucionari[oa]s?|disruptiv[oa]s?|transformar[aá]? (totalmente|por completo)|game ?changer|sin precedentes|el mejor del (pa[ií]s|mundo)|los? m[aá]s innovador(es)?|[uú]nic[oa] en el mundo|garantizad[oa]|100 ?% (seguro|garantizado))\b/i, 'Suena a humo: cambia el adjetivo por una cifra que puedas defender (tiempo ahorrado, % de mejora, usuarios).'],
  [/\b(necesito|quiero) (presupuesto|inversi[oó]n|dinero)\b(?![^.]*\b(para|en|de) \d)/i, 'Pides recursos sin decir cuánto ni para qué resultado: indica monto, plazo y retorno esperado.'],
]
export const toneWarnings = (text) => DEFENSIVE.filter(([re]) => re.test(text)).map(([, tip]) => tip)

const GREET = { Dirección: 'Equipo de Dirección:', Inversionistas: 'Estimados inversionistas:', Equipo: 'Hola, equipo:', Cliente: 'Estimado cliente:', 'Otra área': 'Hola:' }
const GOALS = {
  'Informar un retraso': ['Qué pasó', 'Qué ya está resuelto', 'Nueva fecha y plan'],
  'Pedir ayuda': ['Contexto', 'Qué necesito exactamente', 'Para cuándo'],
  Delegar: ['Contexto', 'Qué esperamos como resultado', 'Fecha y cómo te apoyo'],
  'Dar feedback': ['Lo que funcionó', 'Lo que podemos mejorar', 'Próximo paso juntos'],
  Negociar: ['Situación actual', 'Propuesta', 'Qué gana cada parte'],
  'Presentar una propuesta': ['Problema y evidencia', 'Propuesta', 'Lo que pido y resultado esperado'],
}
export const AUDIENCES = Object.keys(GREET)
export const COMM_GOALS = Object.keys(GOALS)

// Estructura un mensaje crudo según destinatario, objetivo y estilo del Clon.
export function draftMessage({ audience, goal, raw, style, name }) {
  const [a, b, c] = GOALS[goal] || GOALS['Pedir ayuda']
  const close = { directo: 'Quedo atento.', ejecutivo: 'Quedo atento a cualquier comentario. Gracias por el apoyo.', mentor: 'Si quieres lo revisamos juntos; cualquier duda me escribes.' }[style] || 'Quedo atento.'
  return `${GREET[audience] || 'Hola:'}\n\n${a}: ${raw.trim()}\n\n${b}: [complétalo con el dato concreto]\n\n${c}: [fecha o siguiente paso]\n\n${close}\n${name || ''}`.trim()
}

const SOFT_PLANS = {
  comunicacion: ['Escribe cada mensaje importante con la estructura contexto → impacto → pedido.', 'Pide a un colega que resuma lo que entendió de tu último mensaje.', 'Graba un audio de 1 minuto explicando tu proyecto y escúchalo.'],
  negociacion: ['Antes de cada reunión anota tu mejor alternativa si no hay acuerdo.', 'Practica preguntar "¿qué necesitarías para decir que sí?".', 'Registra una negociación por semana: qué cediste y qué ganaste.'],
  liderazgo: ['Haz un 1:1 de 15 min con alguien del equipo esta semana.', 'Delega una tarea completa con criterio de éxito claro.', 'Reconoce en público un logro concreto de otra persona.'],
  delegacion: ['Lista 3 tareas que solo haces tú y documenta una.', 'Delega con brief: contexto, resultado esperado, fecha.', 'Resiste corregir: revisa solo al final.'],
  feedback: ['Usa el formato situación → comportamiento → impacto.', 'Pide feedback sobre ti antes de darlo.', 'Da un feedback positivo específico al día.'],
}
export function practicePlan(skill) {
  const key = Object.keys(SOFT_PLANS).find((k) => norm(skill.name).includes(k))
  if (key) return SOFT_PLANS[key]
  return skill.kind === 'blanda'
    ? [`Observa a alguien que domine "${skill.name}" y anota 3 conductas.`, `Practica "${skill.name}" en una situación real esta semana.`, 'Pide feedback específico a una persona de confianza.']
    : [`Construye un mini-proyecto de 2 h usando ${skill.name}.`, `Enseña a alguien un concepto de ${skill.name} (enseñar fija el conocimiento).`, `Lee una fuente oficial o changelog reciente de ${skill.name} y guarda lo aprendido como memoria.`]
}
