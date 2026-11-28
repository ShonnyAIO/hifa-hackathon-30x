import { useState } from 'react'
import { PenLine, Copy, Check, AlertTriangle, Lightbulb, Sparkles, Loader2 } from 'lucide-react'
import { AUDIENCES, COMM_GOALS, draftMessage, toneWarnings, search, MEMORY_TYPES } from '../../brain'
import { Card, Badge, Button, Field, inputCls, SpeakButton } from '../../ui'
import { persona, memoryBlock } from '../../llm'
import { useAI } from './ai'

export default function Communication({ brain }) {
  const [audience, setAudience] = useState(AUDIENCES[0])
  const [goal, setGoal] = useState(COMM_GOALS[0])
  const [raw, setRaw] = useState('')
  const [draft, setDraft] = useState('')
  const [copied, setCopied] = useState(false)
  const ai = useAI()

  const warnings = toneWarnings(raw)
  const related = search(brain.memories, raw).filter((m) => m.type !== 'tendencia')
  const writeAI = async () => {
    setCopied(false)
    const r = await ai.run([{ role: 'system', content: persona(brain.profile) }, { role: 'user', content: `${memoryBlock(related)}\n\nDATOS:\nDestinatario: ${audience}\nObjetivo: ${goal}\nBorrador crudo: ${raw}\n\nRedacta el mensaje final listo para enviar, en mi estilo. Quita cualquier tono defensivo o de culpa y cualquier exageración (\"revolucionario\", \"transformar totalmente\", \"los más innovadores\"): para gerentes, directivos o inversionistas el impacto se demuestra con evidencia. Usa las cifras de la memoria tal como están, sin extender su alcance a otros procesos. Estructura: problema concreto → evidencia propia → propuesta → lo que pides (monto, plazo, equipo) → siguiente paso. No afirmes nada que no esté en el borrador o la memoria (por ejemplo, no digas que ya se resolvió si no lo dije): si falta un dato, déjalo como [dato]. Usa la memoria solo como criterio, sin citas [n] en el mensaje. Devuelve solo el mensaje.` }])
    if (r) setDraft(r.text.replace(/\s*\[\d+(?:\s*,\s*\d+)*\]/g, '')) // sin citas [n] en un mensaje para enviar
  }
  const generate = () => { setDraft(draftMessage({ audience, goal, raw, style: brain.profile.style, name: brain.profile.name })); setCopied(false) }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-4 p-5">
        <p className="flex items-center gap-2 text-sm font-medium"><PenLine className="size-4 text-emerald-400" />Asistente de comunicación</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Para quién"><select className={inputCls} value={audience} onChange={(e) => setAudience(e.target.value)}>{AUDIENCES.map((a) => <option key={a}>{a}</option>)}</select></Field>
          <Field label="Objetivo"><select className={inputCls} value={goal} onChange={(e) => setGoal(e.target.value)}>{COMM_GOALS.map((g) => <option key={g}>{g}</option>)}</select></Field>
        </div>
        <Field label="Lo que quieres decir, tal cual te sale">
          <textarea rows={5} className={inputCls} value={raw} onChange={(e) => setRaw(e.target.value)} placeholder="Ej. El release se atrasa 2 días porque la sincronización con el ERP falló y no es mi culpa..." />
        </Field>
        {warnings.length > 0 && (
          <ul className="space-y-1.5" aria-live="polite">
            {warnings.map((w) => <li key={w} className="flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-2 text-xs text-amber-200"><AlertTriangle className="size-3.5 shrink-0" />{w}</li>)}
          </ul>
        )}
        <div className="flex flex-wrap gap-2">
          <Button disabled={!raw.trim() || ai.loading} onClick={writeAI}>{ai.loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}Redactar con IA</Button>
          <Button variant="ghost" disabled={!raw.trim()} onClick={generate}>Solo estructura (sin IA)</Button>
        </div>
        {ai.error && <p className="text-xs text-amber-200">{ai.error} Usa "Solo estructura" mientras tanto.</p>}
        {ai.provider && !ai.loading && <Badge tone="neural">Redactado por {ai.provider} vía ShonnyProxy</Badge>}
      </Card>

      <div className="space-y-4">
        <Card className="p-5">
          <p className="text-sm font-medium text-zinc-400">Borrador en tu estilo · editable</p>
          <textarea rows={11} className={`${inputCls} mt-2 leading-relaxed`} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Aquí aparece tu mensaje estructurado." aria-label="Borrador del mensaje" />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="ghost" disabled={!draft} onClick={() => navigator.clipboard?.writeText(draft).then(() => setCopied(true))}>{copied ? <Check className="size-4" /> : <Copy className="size-4" />}{copied ? 'Copiado' : 'Copiar'}</Button>
            <SpeakButton text={draft} disabled={!draft} />
          </div>
        </Card>
        <Card className="p-5">
          <p className="flex items-center gap-2 text-sm font-medium"><Lightbulb className="size-4 text-violet-300" />Tu memoria relacionada</p>
          {related.length ? (
            <ul className="mt-3 space-y-2">
              {related.map((m) => <li key={m.id} className="rounded-lg bg-zinc-900 p-2.5 text-sm text-zinc-300"><Badge tone={MEMORY_TYPES[m.type].tone} className="mr-2">{MEMORY_TYPES[m.type].label}</Badge>{m.text}</li>)}
            </ul>
          ) : <p className="mt-2 text-sm text-zinc-400">Escribe tu mensaje y aquí aparecen tus criterios y experiencias relacionadas.</p>}
        </Card>
      </div>
    </div>
  )
}
