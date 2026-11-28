import { useState } from 'react'
import { Trash2, Search, Plus } from 'lucide-react'
import { MEMORY_TYPES, INTERVIEW, uid } from '../../brain'
import { Badge, Button, Field, inputCls } from '../../ui'

const fmt = (d) => new Date(d).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export default function Memory({ brain, update }) {
  const [form, setForm] = useState({ type: 'conocimiento', text: '', tags: '' })
  const [filter, setFilter] = useState('todas')
  const [q, setQ] = useState('')
  const [saved, setSaved] = useState(false)

  const add = (e) => {
    e.preventDefault()
    if (!form.text.trim()) return
    const m = { id: uid(), type: form.type, text: form.text.trim(), tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean), date: new Date().toISOString(), source: 'Captura manual' }
    update((b) => ({ memories: [m, ...b.memories] }))
    setForm({ ...form, text: '', tags: '' })
    setSaved(true)
  }
  const remove = (m) => { if (confirm('¿Borrar esta memoria? Tu Clon dejará de saberla.')) update((b) => ({ memories: b.memories.filter((x) => x.id !== m.id) })) }

  const count = (t) => brain.memories.filter((m) => m.type === t).length
  const list = brain.memories.filter((m) => (filter === 'todas' || m.type === filter) && (!q || norm(`${m.text} ${m.tags.join(' ')}`).includes(norm(q))))
  const prompt = INTERVIEW.find((i) => i.type === form.type)?.q

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,22rem)_1fr]">
      <section aria-labelledby="cap">
        <h1 className="text-3xl font-semibold tracking-tight">Memoria</h1>
        <p className="mt-2 text-zinc-400">Lo que tu Clon sabe de ti. Cada memoria es una fuente que puede citar.</p>

        <form onSubmit={add} className="mt-8 space-y-4 lg:sticky lg:top-8">
          <h2 id="cap" className="font-medium">Guardar algo nuevo</h2>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Tipo de memoria">
            {Object.entries(MEMORY_TYPES).filter(([k]) => k !== 'tendencia').map(([k, t]) => (
              <button type="button" role="radio" aria-checked={form.type === k} key={k} onClick={() => setForm({ ...form, type: k })}
                className={`min-h-9 rounded-full border px-3 text-sm transition ${form.type === k ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-200' : 'border-zinc-800 text-zinc-400 hover:text-zinc-200'}`}>{t.label}</button>
            ))}
          </div>
          {prompt && <p className="text-sm text-zinc-400">Pista: {prompt}</p>}
          <Field label="Qué quieres que tu Clon recuerde">
            <textarea rows={4} className={inputCls} value={form.text} onChange={(e) => { setForm({ ...form, text: e.target.value }); setSaved(false) }} placeholder="Qué pasó, qué decidiste y por qué…" />
          </Field>
          <Field label="Etiquetas, separadas por coma (opcional)"><input className={inputCls} value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="inventario, cliente X" /></Field>
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={!form.text.trim()}><Plus className="size-4" />Guardar memoria</Button>
            {saved && <span role="status" className="text-sm text-emerald-400">Guardada.</span>}
          </div>
        </form>
      </section>

      <section aria-labelledby="lib">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="lib" className="text-xl font-semibold">{brain.memories.length} memorias</h2>
          <label className="relative block w-full sm:w-64">
            <span className="sr-only">Buscar en tu memoria</span>
            <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-zinc-400" />
            <input className={`${inputCls} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar…" />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Filtrar por tipo">
          {[['todas', 'Todas', brain.memories.length], ...Object.entries(MEMORY_TYPES).map(([k, t]) => [k, t.label, count(k)])].map(([k, label, n]) => (
            <button key={k} role="radio" aria-checked={filter === k} onClick={() => setFilter(k)}
              className={`min-h-9 rounded-full px-3 text-sm transition ${filter === k ? 'bg-zinc-100 text-zinc-900' : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'}`}>
              {label} <span className="tabular-nums opacity-60">{n}</span>
            </button>
          ))}
        </div>

        <ul className="mt-6 divide-y divide-zinc-800/80">
          {list.map((m) => (
            <li key={m.id} className="group flex gap-4 py-4">
              <div className="min-w-0 flex-1">
                <p className="leading-relaxed text-zinc-200">{m.text}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                  <Badge tone={MEMORY_TYPES[m.type].tone}>{MEMORY_TYPES[m.type].label}</Badge>
                  <span>{m.source?.startsWith('http') ? <a href={m.source} target="_blank" rel="noreferrer" className="text-violet-300 underline">fuente externa</a> : m.source || 'memoria'}</span>
                  <span>{fmt(m.date)}</span>
                  {m.tags.map((t) => <span key={t}>#{t}</span>)}
                </div>
              </div>
              <button onClick={() => remove(m)} aria-label="Borrar memoria" className="self-start rounded-md p-2 text-zinc-600 opacity-60 transition hover:bg-rose-500/10 hover:text-rose-300 group-hover:opacity-100 focus-visible:opacity-100"><Trash2 className="size-4" /></button>
            </li>
          ))}
        </ul>
        {!list.length && <p className="py-8 text-zinc-400">{q ? `Nada coincide con "${q}".` : 'Todavía no hay memorias de este tipo. Guarda la primera a la izquierda.'}</p>}
      </section>
    </div>
  )
}
