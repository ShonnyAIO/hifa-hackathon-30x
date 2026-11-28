import { useState } from 'react'
import { Target, Plus, Trash2, CheckCircle2, Sparkles } from 'lucide-react'
import { practicePlan, uid, search } from '../../brain'
import { persona, memoryBlock } from '../../llm'
import { useAI, AIResult } from './ai'
import { Card, Badge, Button, Radar, inputCls } from '../../ui'

export default function Skills({ brain, update }) {
  const [form, setForm] = useState({ name: '', kind: 'blanda' })
  const [open, setOpen] = useState(brain.skills.find((s) => s.target > s.level)?.id)
  const [note, setNote] = useState('')
  const ai = useAI()
  const [aiFor, setAiFor] = useState(null)
  const planAI = async (s) => {
    setAiFor(s.id)
    const done = brain.practice.filter((p) => p.skillId === s.id).map((p) => p.note).slice(-5).join('; ') || 'ninguna'
    const r = await ai.run([{ role: 'system', content: persona(brain.profile) }, { role: 'user', content: `${memoryBlock(search(brain.memories, s.name, 5))}\n\nDATOS:\nHabilidad: ${s.name} (${s.kind === 'dura' ? 'dura/técnica' : 'blanda'}). Nivel ${s.level}/5, meta ${s.target}/5.\nPrácticas ya registradas: ${done}.\n\nDiseña un plan de 4 semanas para cerrar la brecha, adaptado a mi rol: una acción concreta y medible por semana y cómo sabré que mejoré. Habla como mentor, en viñetas.` }])
    if (r) set(s.id, { plan: { text: r.text, provider: r.provider, date: new Date().toISOString() } }) // se guarda solo
  }

  const set = (id, patch) => update((b) => ({ skills: b.skills.map((s) => s.id === id ? { ...s, ...patch } : s) }))
  const add = (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    update((b) => ({ skills: [...b.skills, { id: uid(), name: form.name.trim(), kind: form.kind, level: 2, target: 4 }] }))
    setForm({ ...form, name: '' })
  }
  const log = (skillId) => {
    update((b) => ({ practice: [...b.practice, { skillId, note: note.trim() || 'Práctica registrada', date: new Date().toISOString() }] }))
    setNote('')
  }
  const sorted = [...brain.skills].sort((a, b) => (b.target - b.level) - (a.target - a.level))

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
      <Card className="flex flex-col items-center p-5">
        <p className="self-start text-sm font-medium">Tu radar de habilidades</p>
        {brain.skills.length >= 3
          ? <Radar items={brain.skills.slice(0, 8).map((s) => [s.name, s.level * 20, s.kind === 'blanda'])} label="Radar de tus habilidades" />
          : <p className="my-10 text-sm text-zinc-400">Agrega al menos 3 habilidades para ver tu radar.</p>}
        <div className="flex gap-2"><Badge tone="mint">Duras</Badge><Badge tone="neural">Blandas</Badge></div>
        <form onSubmit={add} className="mt-5 flex w-full gap-2">
          <input className={`${inputCls} min-w-0 flex-1`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nueva habilidad" aria-label="Nueva habilidad" />
          <select className={`${inputCls} !w-auto`} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })} aria-label="Tipo"><option value="dura">Dura</option><option value="blanda">Blanda</option></select>
          <Button type="submit" aria-label="Agregar habilidad"><Plus className="size-4" /></Button>
        </form>
      </Card>

      <Card className="p-5">
        <p className="flex items-center gap-2 text-sm font-medium"><Target className="size-4 text-emerald-400" />Brechas y plan de mejora</p>
        <ul className="mt-3 space-y-2">
          {sorted.map((s) => {
            const gap = s.target - s.level
            const done = brain.practice.filter((p) => p.skillId === s.id)
            return (
              <li key={s.id} className="rounded-lg border border-zinc-800">
                <button onClick={() => setOpen(open === s.id ? null : s.id)} aria-expanded={open === s.id} className="flex w-full items-center gap-3 p-3 text-left">
                  <span className="flex-1 text-sm">{s.name} <Badge tone={s.kind === 'dura' ? 'mint' : 'neural'} className="ml-1">{s.kind}</Badge></span>
                  <span className="text-xs text-zinc-400">{s.level}/5 → {s.target}/5</span>
                  <Badge tone={gap > 1 ? 'red' : gap === 1 ? 'amber' : 'mint'}>{gap > 0 ? `Brecha ${gap}` : 'En meta'}</Badge>
                </button>
                {open === s.id && (
                  <div className="rise space-y-3 border-t border-zinc-800 p-3">
                    <div className="flex flex-wrap gap-4">
                      {['level', 'target'].map((k) => (
                        <label key={k} className="flex items-center gap-2 text-xs text-zinc-400">
                          {k === 'level' ? 'Nivel hoy' : 'Meta'}
                          <input type="range" min="1" max="5" value={s[k]} onChange={(e) => set(s.id, { [k]: +e.target.value })} className="accent-emerald-500" />
                          <span className="tabular-nums text-zinc-200">{s[k]}</span>
                        </label>
                      ))}
                      <button onClick={() => update((b) => ({ skills: b.skills.filter((x) => x.id !== s.id) }))} className="ml-auto text-xs text-zinc-400 hover:text-rose-300"><Trash2 className="mr-1 inline size-3.5" />Quitar</button>
                    </div>
                    {gap > 0 && (
                      <ol className="space-y-1.5 text-sm text-zinc-300">
                        {practicePlan(s).map((t, i) => <li key={t} className="flex gap-2"><span className="text-emerald-400">{i + 1}.</span>{t}</li>)}
                      </ol>
                    )}
                    <Button variant="neural" className="!py-1.5" disabled={ai.loading} onClick={() => planAI(s)}><Sparkles className="size-4" />{s.plan ? 'Regenerar plan con IA' : 'Plan personalizado con IA'}</Button>
                    {aiFor === s.id && (ai.loading || ai.error)
                      ? <AIResult ai={ai} label={`Plan para ${s.name}`} />
                      : s.plan && <AIResult ai={s.plan} label={`Plan para ${s.name} · guardado ${new Date(s.plan.date).toLocaleDateString('es', { day: 'numeric', month: 'short' })}`} />}
                    <form onSubmit={(e) => { e.preventDefault(); log(s.id) }} className="flex gap-2">
                      <input className={`${inputCls} min-w-0 flex-1 !py-1.5`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="¿Qué practicaste? (opcional)" aria-label="Nota de práctica" />
                      <Button type="submit" variant="ghost" className="!py-1.5"><CheckCircle2 className="size-4" />Registrar práctica</Button>
                    </form>
                    {done.length > 0 && (
                      <p className="text-xs text-zinc-400">{done.length} práctica{done.length > 1 ? 's' : ''} registrada{done.length > 1 ? 's' : ''} · última: “{done.at(-1).note}”</p>
                    )}
                  </div>
                )}
              </li>
            )
          })}
          {!brain.skills.length && <p className="text-sm text-zinc-400">Sin habilidades todavía.</p>}
        </ul>
      </Card>
    </div>
  )
}
