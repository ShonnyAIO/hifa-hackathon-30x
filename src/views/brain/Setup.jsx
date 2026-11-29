import { useState } from 'react'
import { ArrowRight, ArrowLeft, Plus, X, Upload, Sparkles, Check, FolderOpen, Keyboard, Mic, FileText, Loader2, AlertTriangle } from 'lucide-react'
import { INTERVIEW, MEMORY_TYPES, EMPTY, uid, validateBrain, missingQuestions, stripContact } from '../../brain'
import { readCv, draftBrain } from '../../cv'
import laboratorio from '../../seeds/laboratorio.json'
import ejemplo from '../../seeds/ejemplo.json'
import { Card, Badge, Button, Field, MicButton, inputCls } from '../../ui'

const HARD = ['Python', 'SQL', 'Cloud / AWS', 'ERP / Odoo', 'Análisis de datos', 'IA aplicada']
const SOFT = ['Comunicación', 'Negociación', 'Liderazgo', 'Delegación', 'Feedback', 'Gestión del tiempo']

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

const VOICE_GUIDE = ['Tu nombre, tu rol y tu área', 'Qué sabes hacer que pocos dominan', 'Un logro con cifras: cómo era antes y después', 'Las herramientas o habilidades que usas a diario', 'Cómo prefieres comunicarte: directo, ejecutivo o como mentor']

export default function Setup({ onDone, onImport, cloud = false }) {
  const [mode, setMode] = useState(null) // null = elegir | form | voice | cv
  const [step, setStep] = useState(0)
  const [imported, setImported] = useState([]) // memorias que salieron del CV o de la nota de voz
  const [origin, setOrigin] = useState('')
  const [rawOnly, setRawOnly] = useState(false) // la IA no respondió: el texto se guardó tal cual
  const [drafting, setDrafting] = useState(false)
  const [draftErr, setDraftErr] = useState(null) // { message, text, source }
  const [cvText, setCvText] = useState('')
  const [p, setP] = useState({ name: '', role: '', area: '', style: 'directo', interests: '' })
  const [skills, setSkills] = useState([])
  const [newSkill, setNewSkill] = useState({ name: '', kind: 'dura' })
  const [answers, setAnswers] = useState({})

  const addSkill = (name, kind) => {
    if (!name.trim() || skills.some((s) => s.name.toLowerCase() === name.trim().toLowerCase())) return
    setSkills([...skills, { id: uid(), name: name.trim(), kind, level: 2, target: 4 }])
    setNewSkill({ name: '', kind })
  }
  const applyDraft = (d, source) => {
    if (d.profile) setP((x) => ({ ...x, name: d.profile.name || x.name, role: d.profile.role || x.role, area: d.profile.area || x.area, style: d.profile.style, interests: d.profile.interests.join(', ') || x.interests }))
    setSkills((cur) => [...cur, ...d.skills.filter((s) => !cur.some((c) => c.name.toLowerCase() === s.name.toLowerCase()))])
    setImported(d.memories)
    setOrigin(source); setRawOnly(false)
    setMode('form'); setStep(0)
  }
  const draft = async (text, source) => {
    setDrafting(true); setDraftErr(null)
    try { applyDraft(await draftBrain(text, source), source) } catch (e) { setDraftErr({ message: e.message, text, source }) }
    setDrafting(false)
  }
  // Si la IA no responde, el texto no se pierde: entra como una memoria y se sigue con el formulario.
  const keepRaw = () => {
    setImported([{ id: uid(), type: 'experiencia', text: stripContact(draftErr.text).slice(0, 4000), tags: [], date: new Date().toISOString(), source: draftErr.source }])
    setOrigin(draftErr.source); setRawOnly(true); setDraftErr(null); setMode('form'); setStep(0)
  }
  const readFile = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setDrafting(true); setDraftErr(null)
    try { setCvText(await readCv(f)) } catch (err) { setDraftErr({ message: err.message, text: '', source: 'CV' }) }
    setDrafting(false)
  }
  const questions = imported.length ? missingQuestions(imported) : INTERVIEW

  const finish = () => {
    const now = new Date().toISOString()
    onDone({
      ...EMPTY,
      profile: { name: p.name.trim(), role: p.role.trim(), area: p.area.trim(), style: p.style, interests: p.interests.split(',').map((x) => x.trim()).filter(Boolean) },
      skills,
      memories: [...imported, ...questions.filter((q) => answers[q.id]?.trim()).map((q) => ({ id: uid(), type: q.type, text: answers[q.id].trim(), tags: [], date: now, source: 'Entrevista inicial' }))],
    })
  }

  const steps = ['Quién eres', 'Tus habilidades', 'Tu memoria tácita']
  const head = (
    <div className="text-center">
      <Badge tone="mint"><Sparkles className="size-3" />Empieza desde cero</Badge>
      <h1 className="mt-3 text-2xl font-semibold">Crea tu propio Segundo Cerebro</h1>
      <p className="text-sm text-zinc-400">{cloud ? 'Se guarda en tu cuenta.' : 'Se guarda en este navegador.'} Puedes exportarlo cuando quieras.</p>
    </div>
  )

  if (!mode) {
    const options = [
      ['form', Keyboard, 'Llenar el formulario', 'Tres pasos: quién eres, tus habilidades y una entrevista corta.'],
      ['voice', Mic, 'Contarlo con una nota de voz', 'Habla de 1 a 3 minutos sobre ti. Armamos el borrador y lo revisas.'],
      ['cv', FileText, 'Subir mi CV', 'PDF o texto. Leemos tu experiencia y luego te preguntamos lo que el CV no dice.'],
    ]
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        {head}
        <h2 className="text-center text-lg font-medium text-zinc-100">¿Cómo quieres empezar?</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {options.map(([id, Icon, t, d]) => (
            <button key={id} onClick={() => setMode(id)} className="group flex flex-col items-start gap-3 rounded-xl border border-zinc-800 bg-panel p-5 text-left transition hover:border-emerald-500/50">
              <Icon className="size-6 text-emerald-400" aria-hidden />
              <span className="font-semibold text-zinc-100">{t}</span>
              <span className="text-sm text-zinc-400">{d}</span>
            </button>
          ))}
        </div>
        <p className="text-center text-xs text-zinc-400">Con la nota de voz o el CV, el texto se envía al modelo de IA para armar tu borrador. Antes quitamos correos, teléfonos y enlaces.</p>
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-violet-300 hover:text-violet-200">
            <Upload className="size-4" />Ya tengo un archivo de cerebro (.json)
            <input type="file" accept="application/json,.json" className="sr-only" onChange={onImport} />
          </label>
          <button onClick={() => onDone(validateBrain(ejemplo))} className="inline-flex min-h-11 items-center gap-2 text-zinc-400 hover:text-zinc-200"><Sparkles className="size-4" />Ver un ejemplo</button>
          <button onClick={() => onDone(validateBrain(laboratorio))} className="inline-flex min-h-11 items-center gap-2 text-zinc-400 hover:text-zinc-200"><FolderOpen className="size-4" />Ejemplo académico</button>
        </div>
      </div>
    )
  }

  if (mode === 'voice' || mode === 'cv') {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        {head}
        <Card className="rise space-y-5 p-6">
          {mode === 'voice' ? (
            <>
              <h2 className="text-lg font-semibold">Preséntate con una nota de voz</h2>
              <p className="text-sm text-zinc-400">Habla con naturalidad, de 1 a 3 minutos. Puedes contar:</p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-300">{VOICE_GUIDE.map((g) => <li key={g}>{g}</li>)}</ul>
              <div className="flex justify-center pt-2"><MicButton big label="Grabar mi presentación" disabled={drafting} onText={(t) => draft(t, 'Nota de voz')} /></div>
            </>
          ) : (
            <>
              <h2 className="text-lg font-semibold">Sube tu CV</h2>
              <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 p-4 text-sm text-zinc-300 hover:border-emerald-500/50">
                <FileText className="size-6 text-emerald-400" aria-hidden />
                Elegir archivo PDF o TXT (máximo 5 MB)
                <input type="file" accept="application/pdf,.pdf,text/plain,.txt,.md" className="sr-only" onChange={readFile} />
              </label>
              <Field label="O pega aquí el texto de tu CV (por ejemplo, desde Word)">
                <textarea rows={6} className={inputCls} value={cvText} onChange={(e) => setCvText(e.target.value)} placeholder="Experiencia, educación, habilidades…" />
              </Field>
              <Button className="w-full" disabled={drafting || cvText.trim().length < 80} onClick={() => draft(cvText, 'CV')}><Sparkles className="size-4" />Armar mi cerebro con este CV</Button>
            </>
          )}
          {drafting && <p role="status" className="flex items-center gap-2 text-sm text-zinc-300"><Loader2 className="size-4 animate-spin text-emerald-400" />Leyendo y armando tu borrador con el modelo LLM…</p>}
          {draftErr && (
            <div role="alert" className="space-y-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-200">
              <p className="flex gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{draftErr.message}</p>
              {draftErr.text && <Button variant="ghost" onClick={keepRaw}>Guardar el texto y seguir con el formulario</Button>}
            </div>
          )}
          <div className="border-t border-zinc-800 pt-4">
            <Button variant="ghost" onClick={() => { setMode(null); setDraftErr(null) }}><ArrowLeft className="size-4" />Elegir otra forma</Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {head}
      {origin && <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-200"><Check className="mr-1 inline size-4" />{rawOnly
        ? `Guardamos el texto de tu ${origin === 'CV' ? 'CV' : 'nota de voz'} como una memoria. Completa los pasos a mano.`
        : `Armamos un borrador con tu ${origin === 'CV' ? 'CV' : 'nota de voz'}: ${plural(imported.length, 'memoria')} y ${plural(skills.length, 'habilidad', 'habilidades')}. Revisa y corrige cada paso.`}</p>}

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
            {!origin && <p className="rounded-lg border border-violet-500/30 bg-violet-500/5 p-3 text-sm text-violet-200">¿No tienes CV a mano? Responde cada pregunta con una nota de voz: la transcribimos y la puedes corregir antes de activar tu Clon. El audio no se guarda.</p>}
            {imported.length > 0 && (
              <details className="rounded-lg border border-zinc-800 p-3 text-sm">
                <summary className="cursor-pointer text-zinc-300">Ya tenemos {plural(imported.length, 'memoria')} de tu {origin === 'CV' ? 'CV' : 'nota de voz'}. {questions.length ? 'Solo te preguntamos lo que falta.' : 'Cubren todos los tipos de memoria.'}</summary>
                <ul className="mt-2 space-y-1.5 text-zinc-400">
                  {imported.map((m) => (
                    <li key={m.id} className="flex items-start gap-2">
                      <Badge tone={MEMORY_TYPES[m.type].tone}>{MEMORY_TYPES[m.type].label}</Badge>
                      <span className="flex-1">{m.text}</span>
                      <button onClick={() => setImported(imported.filter((x) => x.id !== m.id))} aria-label="Quitar esta memoria" className="p-1 text-zinc-400 hover:text-rose-300"><X className="size-3.5" /></button>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {questions.map((q) => (
              <Field key={q.id} label={MEMORY_TYPES[q.type].label}>
                <p className="text-sm text-zinc-300">{q.q}</p>
                <textarea rows={2} className={inputCls} value={answers[q.id] || ''} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} />
                <MicButton onText={(t) => setAnswers((a) => ({ ...a, [q.id]: [a[q.id]?.trim(), t].filter(Boolean).join(' ') }))} />
              </Field>
            ))}
          </>
        )}

        <div className="flex justify-between border-t border-zinc-800 pt-4">
          <Button variant="ghost" onClick={() => (step ? setStep(step - 1) : setMode(null))}><ArrowLeft className="size-4" />Atrás</Button>
          {step < 2
            ? <Button disabled={step === 0 && !p.name.trim()} onClick={() => setStep(step + 1)}>Continuar<ArrowRight className="size-4" /></Button>
            : <Button onClick={finish}><Sparkles className="size-4" />Activar mi Clon</Button>}
        </div>
      </Card>
    </div>
  )
}
