import { useState } from 'react'
import { Activity, Plus, Trash2, AlertTriangle, CheckCircle2, HeartPulse, Sparkles } from 'lucide-react'
import { MEMORY_TYPES, indicatorStatus, uid } from '../../brain'
import { Card, Badge, Button, Field, Progress, inputCls } from '../../ui'
import { persona } from '../../llm'
import { useAI, AIResult } from './ai'

const TACIT_TYPES = ['conocimiento', 'experiencia', 'anecdota', 'arrepentimiento', 'criterio']

function Spark({ history, threshold }) {
  if (history.length < 2) return null
  const vs = history.map((h) => h.v).concat(threshold)
  const lo = Math.min(...vs), hi = Math.max(...vs), span = hi - lo || 1
  const y = (v) => 28 - ((v - lo) / span) * 24
  const pts = history.map((h, i) => `${(i / (history.length - 1)) * 120},${y(h.v)}`).join(' ')
  return (
    <svg viewBox="0 0 120 32" className="h-8 w-28" aria-hidden>
      <line x1="0" x2="120" y1={y(threshold)} y2={y(threshold)} stroke="#f43f5e" strokeOpacity=".5" strokeDasharray="3 3" />
      <polyline points={pts} fill="none" stroke="#10b981" strokeWidth="1.5" />
    </svg>
  )
}

export default function Monitoring({ brain, update }) {
  const [form, setForm] = useState({ name: '', unit: '', threshold: '', direction: 'max' })
  const [vals, setVals] = useState({})
  const ai = useAI()

  const add = (e) => {
    e.preventDefault()
    if (!form.name.trim() || form.threshold === '') return
    update((b) => ({ indicators: [...b.indicators, { id: uid(), name: form.name.trim(), unit: form.unit.trim(), threshold: Number(form.threshold), direction: form.direction, history: [] }] }))
    setForm({ name: '', unit: '', threshold: '', direction: 'max' })
  }
  const record = (id) => {
    const v = Number(vals[id])
    if (vals[id] === undefined || vals[id] === '' || !Number.isFinite(v)) return
    update((b) => ({ indicators: b.indicators.map((i) => i.id === id ? { ...i, history: [...i.history, { t: new Date().toISOString(), v }].slice(-200) } : i) }))
    setVals({ ...vals, [id]: '' })
  }

  const alerts = brain.indicators.filter((i) => indicatorStatus(i) === 'alerta')
  const covered = TACIT_TYPES.filter((t) => brain.memories.some((m) => m.type === t)).length
  const gaps = brain.skills.filter((s) => s.target > s.level)
  const last = brain.memories.map((m) => m.date).sort().at(-1)
  const days = last ? Math.floor((Date.now() - new Date(last)) / 864e5) : null
  const analyze = () => {
    const ind = brain.indicators.map((i) => `- ${i.name}: valores ${i.history.slice(-10).map((h) => h.v).join(', ') || 'sin datos'}${i.unit}; alerta si ${i.direction === 'max' ? '>' : '<'} ${i.threshold}${i.unit}; estado ${indicatorStatus(i)}`).join('\n') || '- sin indicadores'
    const sk = gaps.map((s) => `- ${s.name} (${s.kind}): ${s.level}/5 → meta ${s.target}/5`).join('\n') || '- sin brechas'
    ai.run([{ role: 'system', content: persona(brain.profile) }, { role: 'user', content: `DATOS:\nIndicadores:\n${ind}\nBrechas de habilidades:\n${sk}\nMemoria tácita cubierta: ${covered}/${TACIT_TYPES.length}. Días sin capturar memoria: ${days ?? 'nunca'}.\n\nHaz un diagnóstico breve: qué está en riesgo, la tendencia de cada indicador y las 3 acciones prioritarias para esta semana, en viñetas.` }])
  }

  return (
    <div className="space-y-4">
      {alerts.length > 0 && (
        <div className="rise space-y-2" role="alert">
          {alerts.map((i) => (
            <p key={i.id} className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/5 p-3 text-sm text-rose-200">
              <AlertTriangle className="size-4 shrink-0" />{i.name}: {i.history.at(-1).v}{i.unit} {i.direction === 'max' ? 'supera' : 'está por debajo de'} el umbral ({i.threshold}{i.unit}).
            </p>
          ))}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-5">
          <p className="flex items-center gap-2 text-sm font-medium"><Activity className="size-4 text-emerald-400" />Indicadores que vigila tu Clon</p>
          <ul className="mt-3 space-y-2">
            {brain.indicators.map((i) => {
              const st = indicatorStatus(i)
              const lastV = i.history.at(-1)
              return (
                <li key={i.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-zinc-800 p-3">
                  {st === 'alerta' ? <AlertTriangle className="size-4 text-rose-300" /> : st === 'ok' ? <CheckCircle2 className="size-4 text-emerald-400" /> : <Activity className="size-4 text-zinc-400" />}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{i.name}</p>
                    <p className="text-xs text-zinc-400">{lastV ? `Último: ${lastV.v}${i.unit}` : 'Sin datos'} · alerta si {i.direction === 'max' ? '>' : '<'} {i.threshold}{i.unit}</p>
                  </div>
                  <Spark history={i.history} threshold={i.threshold} />
                  <form className="flex gap-1.5" onSubmit={(e) => { e.preventDefault(); record(i.id) }}>
                    <input type="number" step="any" className={`${inputCls} !w-24 !py-1`} value={vals[i.id] ?? ''} onChange={(e) => setVals({ ...vals, [i.id]: e.target.value })} placeholder="Valor" aria-label={`Nuevo valor de ${i.name}`} />
                    <Button type="submit" variant="ghost" className="!py-1">Registrar</Button>
                  </form>
                  <button onClick={() => update((b) => ({ indicators: b.indicators.filter((x) => x.id !== i.id) }))} aria-label={`Borrar ${i.name}`} className="text-zinc-600 hover:text-rose-300"><Trash2 className="size-4" /></button>
                </li>
              )
            })}
            {!brain.indicators.length && <p className="text-sm text-zinc-400">Agrega lo que quieres vigilar: incidentes por semana, tickets abiertos, horas de foco, NPS...</p>}
          </ul>
          <form onSubmit={add} className="mt-4 grid gap-2 border-t border-zinc-800 pt-4 sm:grid-cols-[1.5fr_0.6fr_0.8fr_1fr_auto] sm:items-end">
            <Field label="Indicador"><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ej. Tickets abiertos" /></Field>
            <Field label="Unidad"><input className={inputCls} value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="%" /></Field>
            <Field label="Umbral"><input type="number" step="any" className={inputCls} value={form.threshold} onChange={(e) => setForm({ ...form, threshold: e.target.value })} /></Field>
            <Field label="Alertar si">
              <select className={inputCls} value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value })}>
                <option value="max">Supera el umbral</option>
                <option value="min">Baja del umbral</option>
              </select>
            </Field>
            <Button type="submit" disabled={!form.name.trim() || form.threshold === ''}><Plus className="size-4" />Agregar</Button>
          </form>
        </Card>

        <Card className="space-y-4 p-5">
          <p className="flex items-center gap-2 text-sm font-medium"><HeartPulse className="size-4 text-violet-300" />Salud de tu Segundo Cerebro</p>
          <div>
            <div className="mb-1 flex justify-between text-xs"><span className="text-zinc-400">Memoria tácita cubierta</span><span>{covered}/{TACIT_TYPES.length}</span></div>
            <Progress value={(covered / TACIT_TYPES.length) * 100} />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {TACIT_TYPES.map((t) => <Badge key={t} tone={brain.memories.some((m) => m.type === t) ? 'mint' : 'zinc'}>{MEMORY_TYPES[t].label}</Badge>)}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-zinc-900 p-2"><p className="text-xl font-semibold">{brain.memories.length}</p><p className="text-xs text-zinc-400">memorias</p></div>
            <div className="rounded-lg bg-zinc-900 p-2"><p className="text-xl font-semibold text-amber-300">{gaps.length}</p><p className="text-xs text-zinc-400">brechas</p></div>
            <div className="rounded-lg bg-zinc-900 p-2"><p className={`text-xl font-semibold ${days > 7 ? 'text-rose-300' : ''}`}>{days ?? '—'}</p><p className="text-xs text-zinc-400">días sin capturar</p></div>
          </div>
          {days > 7 && <p className="text-xs text-rose-200">Llevas más de una semana sin alimentar tu memoria. Tu Clon se queda desactualizado.</p>}
          <Button variant="neural" className="w-full" disabled={ai.loading} onClick={analyze}><Sparkles className="size-4" />Diagnóstico con IA</Button>
          <AIResult ai={ai} label="Diagnóstico de tu Clon" />
        </Card>
      </div>
    </div>
  )
}
