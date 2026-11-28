import { useState } from 'react'
import { ArrowRight, ArrowLeft, Plus, X, Upload, Sparkles, Check, FolderOpen } from 'lucide-react'
import { INTERVIEW, MEMORY_TYPES, EMPTY, uid, validateBrain } from '../../brain'
import laboratorio from '../../seeds/laboratorio.json'
import shonny from '../../seeds/shonny.json'
import { Card, Badge, Button, Field, MicButton, inputCls } from '../../ui'

const HARD = ['Python', 'SQL', 'Cloud / AWS', 'ERP / Odoo', 'Análisis de datos', 'IA aplicada']
const SOFT = ['Comunicación', 'Negociación', 'Liderazgo', 'Delegación', 'Feedback', 'Gestión del tiempo']

export default function Setup({ onDone, onImport }) {
  const [step, setStep] = useState(0)
  const [p, setP] = useState({ name: '', role: '', area: '', style: 'directo', interests: '' })
  const [skills, setSkills] = useState([])
  const [newSkill, setNewSkill] = useState({ name: '', kind: 'dura' })
  const [answers, setAnswers] = useState({})

  const addSkill = (name, kind) => {
    if (!name.trim() || skills.some((s) => s.name.toLowerCase() === name.trim().toLowerCase())) return
    setSkills([...skills, { id: uid(), name: name.trim(), kind, level: 2, target: 4 }])
    setNewSkill({ name: '', kind })
  }
  const finish = () => {
    const now = new Date().toISOString()
    onDone({
      ...EMPTY,
      profile: { name: p.name.trim(), role: p.role.trim(), area: p.area.trim(), style: p.style, interests: p.interests.split(',').map((x) => x.trim()).filter(Boolean) },
      skills,
      memories: INTERVIEW.filter((q) => answers[q.id]?.trim()).map((q) => ({ id: uid(), type: q.type, text: answers[q.id].trim(), tags: [], date: now, source: 'Entrevista inicial' })),
    })
  }

  const steps = ['Quién eres', 'Tus habilidades', 'Tu memoria tácita']
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="text-center">
        <Badge tone="mint"><Sparkles className="size-3" />Empieza desde cero</Badge>
        <h1 className="mt-3 text-2xl font-semibold">Crea tu propio Segundo Cerebro</h1>
        <p className="text-sm text-zinc-400">Tus datos se guardan solo en este navegador. Puedes exportarlos e importarlos cuando quieras.</p>
        <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm text-violet-300 hover:text-violet-200">
          <Upload className="size-4" />¿Ya tienes un cerebro? Importar archivo JSON
          <input type="file" accept="application/json,.json" className="sr-only" onChange={onImport} />
        </label>
        <div className="mt-3">
          <Button className="mb-2 mr-2" onClick={() => onDone(validateBrain(shonny))}>
            <Sparkles className="size-4" />Probar con ejemplo real (Jonathan · CV + Laboratorio)
          </Button>
          <Button variant="neural" onClick={() => onDone(validateBrain(laboratorio))}>
            <FolderOpen className="size-4" />Ejemplo académico (UCV · PDCC-IHC)
          </Button>
          <p className="mt-1 text-xs text-zinc-400">Puedes crear tu propio cerebro abajo o cargar un ejemplo real para explorar la app al instante.</p>
        </div>
      </div>

      <ol className="flex gap-2">
        {steps.map((s, i) => (
          <li key={s} className={`flex-1 rounded-lg border p-2.5 text-xs sm:text-sm ${i === step ? 'border-emerald-500/50 bg-emerald-500/5 text-zinc-100' : i < step ? 'border-zinc-800 text-emerald-400' : 'border-zinc-800 text-zinc-400'}`}>
            {i < step ? <Check className="mr-1 inline size-3.5" /> : `${i + 1}. `}{s}
          </li>
        ))}
      </ol>

      <Card className="rise space-y-4 p-5" key={step}>
        {step === 0 && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre *"><input className={inputCls} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} placeholder="Ej. Ana Pérez" autoFocus /></Field>
              <Field label="Rol"><input className={inputCls} value={p.role} onChange={(e) => setP({ ...p, role: e.target.value })} placeholder="Ej. Líder de Operaciones" /></Field>
              <Field label="Área"><input className={inputCls} value={p.area} onChange={(e) => setP({ ...p, area: e.target.value })} placeholder="Ej. Operaciones" /></Field>
              <Field label="Estilo de comunicación">
                <select className={inputCls} value={p.style} onChange={(e) => setP({ ...p, style: e.target.value })}>
                  <option value="directo">Directo y técnico</option>
                  <option value="ejecutivo">Diplomático y ejecutivo</option>
                  <option value="mentor">Didáctico (Mentoría)</option>
                </select>
              </Field>
            </div>
            <Field label="Temas a vigilar en tendencias (separados por coma)">
              <input className={inputCls} value={p.interests} onChange={(e) => setP({ ...p, interests: e.target.value })} placeholder="Ej. logística, inteligencia artificial, ERP" />
            </Field>
          </>
        )}

        {step === 1 && (
          <>
            <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); addSkill(newSkill.name, newSkill.kind) }}>
              <input className={`${inputCls} min-w-0 flex-1`} value={newSkill.name} onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })} placeholder="Escribe una habilidad" aria-label="Nueva habilidad" />
              <select className={`${inputCls} !w-auto`} value={newSkill.kind} onChange={(e) => setNewSkill({ ...newSkill, kind: e.target.value })} aria-label="Tipo de habilidad">
                <option value="dura">Dura (técnica)</option>
                <option value="blanda">Blanda</option>
              </select>
              <Button type="submit"><Plus className="size-4" />Agregar</Button>
            </form>
            <div className="space-y-2">
              <p className="text-xs text-zinc-400">Sugerencias:</p>
              <div className="flex flex-wrap gap-1.5">
                {HARD.map((h) => <button key={h} onClick={() => addSkill(h, 'dura')} className="rounded-md border border-emerald-500/30 px-2 py-1 text-xs text-emerald-300 hover:bg-emerald-500/10">+ {h}</button>)}
                {SOFT.map((h) => <button key={h} onClick={() => addSkill(h, 'blanda')} className="rounded-md border border-violet-500/30 px-2 py-1 text-xs text-violet-300 hover:bg-violet-500/10">+ {h}</button>)}
              </div>
            </div>
            <ul className="space-y-2">
              {skills.map((s) => (
                <li key={s.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 rounded-lg border border-zinc-800 p-3 sm:grid-cols-[1fr_auto_auto_auto]">
                  <span className="flex items-center gap-2 text-sm">{s.name}<Badge tone={s.kind === 'dura' ? 'mint' : 'neural'}>{s.kind}</Badge></span>
                  <button onClick={() => setSkills(skills.filter((x) => x.id !== s.id))} aria-label={`Quitar ${s.name}`} className="text-zinc-400 hover:text-rose-300 sm:order-last"><X className="size-4" /></button>
                  {['level', 'target'].map((k) => (
                    <label key={k} className="flex items-center gap-2 text-xs text-zinc-400">
                      {k === 'level' ? 'Hoy' : 'Meta'}
                      <input type="range" min="1" max="5" value={s[k]} onChange={(e) => setSkills(skills.map((x) => x.id === s.id ? { ...x, [k]: +e.target.value } : x))} className="accent-emerald-500" />
                      <span className="w-3 tabular-nums text-zinc-200">{s[k]}</span>
                    </label>
                  ))}
                </li>
              ))}
              {!skills.length && <p className="text-sm text-zinc-400">Agrega al menos una habilidad dura y una blanda.</p>}
            </ul>
          </>
        )}

        {step === 2 && (
          <>
            <p className="text-sm text-zinc-400">Lo que no está en ningún documento: tus anécdotas, aprendizajes duros y cómo mediste tu impacto. Responde las que quieras; puedes agregar más después.</p>
            <p className="rounded-lg border border-violet-500/30 bg-violet-500/5 p-3 text-sm text-violet-200">¿No tienes CV a mano? Responde cada pregunta con una nota de voz: la transcribimos y la puedes corregir antes de activar tu Clon. El audio no se guarda.</p>
            {INTERVIEW.map((q) => (
              <Field key={q.id} label={MEMORY_TYPES[q.type].label}>
                <p className="text-sm text-zinc-300">{q.q}</p>
                <textarea rows={2} className={inputCls} value={answers[q.id] || ''} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} />
                <MicButton onText={(t) => setAnswers((a) => ({ ...a, [q.id]: [a[q.id]?.trim(), t].filter(Boolean).join(' ') }))} />
              </Field>
            ))}
          </>
        )}

        <div className="flex justify-between border-t border-zinc-800 pt-4">
          <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft className="size-4" />Atrás</Button>
          {step < 2
            ? <Button disabled={step === 0 && !p.name.trim()} onClick={() => setStep(step + 1)}>Continuar<ArrowRight className="size-4" /></Button>
            : <Button onClick={finish}><Sparkles className="size-4" />Activar mi Clon</Button>}
        </div>
      </Card>
    </div>
  )
}
