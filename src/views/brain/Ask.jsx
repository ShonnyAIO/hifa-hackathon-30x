import { useRef, useState } from 'react'
import { ArrowUp, Loader2, AlertTriangle, Cpu, Quote, ShieldCheck, Mic2, ArrowUpRight } from 'lucide-react'
import { MEMORY_TYPES, search } from '../../brain'
import { persona, memoryBlock, contextFor, chat, embed } from '../../llm'
import { Badge, SpeakButton } from '../../ui'
import { plain } from './ai'

// Sugerencias según lo que ya hay en la memoria, para no empezar con la hoja en blanco.
function suggestions(brain) {
  const has = (t) => brain.memories.some((m) => m.type === t)
  const out = []
  if (brain.skills.some((s) => s.kind === 'blanda' && s.target > s.level)) out.push('¿Cómo explico mi impacto a un directivo sin exagerar?')
  if (has('experiencia')) out.push('¿Qué proyecto mío tuvo el resultado más medible?')
  if (has('criterio')) out.push('¿Qué criterio uso para decidir qué construir?')
  if (has('arrepentimiento')) out.push('¿Qué decisión no volvería a tomar?')
  if (has('conocimiento')) out.push('¿Qué sé hacer que pocos dominan?')
  return out.slice(0, 4)
}

export default function Ask({ brain }) {
  const [q, setQ] = useState('')
  const [turns, setTurns] = useState([])
  const busy = turns.at(-1)?.loading
  const inputRef = useRef(null)

  const ask = async (question) => {
    const text = question.trim()
    if (!text || busy) return
    setQ('')
    const hasEmbeddings = brain.memories.some((m) => Array.isArray(m.embedding) && m.embedding.length > 0)
    const qVec = hasEmbeddings ? (await embed([text]))?.[0] : null
    const hits = search(brain.memories, text, 3, qVec)
    const ctx = contextFor(brain.memories, hits)
    const turn = { id: Date.now(), q: text, ctx, hits, loading: true }
    setTurns((t) => [...t, turn])
    const patch = (p) => setTurns((t) => t.map((x) => (x.id === turn.id ? { ...x, ...p } : x)))
    try {
      const r = await chat([{ role: 'system', content: persona(brain.profile) }, { role: 'user', content: `${memoryBlock(ctx)}\n\nPREGUNTA: ${text}` }])
      patch({ loading: false, text: r.text, provider: r.provider })
    } catch (e) {
      patch({ loading: false, error: e.message })
    }
    inputRef.current?.focus()
  }

  const first = brain.profile.name.split(' ')[0]
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-13rem)] max-w-3xl flex-col">
      <h1 className="text-3xl font-semibold tracking-tight">Pregúntale a tu Clon</h1>
      <p className="mt-2 text-zinc-400">Responde como {first}, solo con lo que está en tu memoria ({brain.memories.length} memorias).</p>

      <ol className="mt-8 space-y-8" aria-live="polite">
        {turns.map((t) => (
          <li key={t.id} className="space-y-3">
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-zinc-800 px-4 py-2.5 text-zinc-100">{t.q}</p>
            {t.loading && <p className="flex items-center gap-2 text-sm text-zinc-400"><Loader2 className="size-4 animate-spin text-emerald-400" />Consultando tu memoria con el modelo LLM…</p>}
            {t.text && (
              <div className="border-l-2 border-violet-500/60 pl-4">
                <p className="whitespace-pre-wrap leading-relaxed text-zinc-100">{plain(t.text)}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                  <span className="inline-flex items-center gap-1"><Cpu className="size-3.5" />{t.provider} vía ShonnyProxy</span>
                  <SpeakButton text={t.text} compact />
                </div>
                <details className="mt-3 text-sm">
                  <summary className="cursor-pointer text-zinc-400 hover:text-zinc-200">Ver las {t.ctx.length} memorias consultadas</summary>
                  <ol className="mt-2 space-y-1.5 text-zinc-400">
                    {t.ctx.map((m, i) => <li key={m.id}><span className="text-zinc-400">[{i + 1}]</span> <Badge tone={MEMORY_TYPES[m.type].tone}>{MEMORY_TYPES[m.type].label}</Badge> {m.text}</li>)}
                  </ol>
                </details>
              </div>
            )}
            {t.error && (
              <div className="space-y-2">
                <p className="flex gap-2 text-sm text-amber-200"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{t.error} Te muestro lo que encontré en tu memoria sin IA:</p>
                {t.hits.length ? t.hits.map((m) => <p key={m.id} className="border-l-2 border-zinc-700 pl-3 text-zinc-200">{m.text} <span className="text-xs text-zinc-400">· {m.source || 'memoria'}</span></p>)
                  : <p className="text-sm text-zinc-400">No hay nada sobre eso en tu memoria todavía. Guárdalo en Memoria para que tu Clon lo sepa.</p>}
              </div>
            )}
          </li>
        ))}
      </ol>

      {!turns.length && (
        <div className="mt-8 space-y-8">
          <ul className="grid gap-4 sm:grid-cols-3">
            {[
              [Quote, 'Cita la fuente', 'Cada respuesta dice de qué memoria salió.'],
              [ShieldCheck, 'No inventa', 'Si no está en tu memoria, te lo dice.'],
              [Mic2, 'Habla como tú', { directo: 'Directo y técnico.', ejecutivo: 'Diplomático y ejecutivo.', mentor: 'Didáctico, como mentor.' }[brain.profile.style]],
            ].map(([Icon, t, d]) => (
              <li key={t} className="flex gap-3">
                <Icon className="mt-0.5 size-5 shrink-0 text-violet-300" aria-hidden />
                <span><span className="block font-medium text-zinc-100">{t}</span><span className="block text-sm text-zinc-400">{d}</span></span>
              </li>
            ))}
          </ul>
          <div>
            <h2 className="text-sm font-medium text-zinc-400">Prueba con una de estas</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {suggestions(brain).map((s) => (
                <button key={s} onClick={() => ask(s)} className="group flex min-h-16 items-start justify-between gap-3 rounded-xl border border-zinc-800 bg-panel p-4 text-left text-zinc-200 transition hover:border-emerald-500/50 hover:text-zinc-50">
                  {s}<ArrowUpRight className="size-4 shrink-0 text-zinc-500 transition group-hover:text-emerald-400" aria-hidden />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <form onSubmit={(e) => { e.preventDefault(); ask(q) }} className="sticky bottom-14 -mx-5 mt-auto bg-gradient-to-t from-ink from-70% to-transparent px-5 pb-3 pt-8 lg:bottom-0 lg:mx-0 lg:px-0 lg:pb-6">
        <label htmlFor="ask-input" className="sr-only">Tu pregunta</label>
        <div className="flex items-end gap-2 rounded-2xl border border-zinc-700 bg-panel p-2 shadow-2xl shadow-black/50 focus-within:border-emerald-500/60">
          <textarea id="ask-input" ref={inputRef} rows={1} value={q} onChange={(e) => setQ(e.target.value)} autoFocus
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(q) } }}
            placeholder="Escribe tu pregunta…" className="max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-base text-zinc-100 placeholder:text-zinc-400 focus:outline-none" />
          <button type="submit" disabled={!q.trim() || busy} aria-label="Preguntar"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-30">
            {busy ? <Loader2 className="size-5 animate-spin" /> : <ArrowUp className="size-5" />}
          </button>
        </div>
      </form>
    </div>
  )
}
