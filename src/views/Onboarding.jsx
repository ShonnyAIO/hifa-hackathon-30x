import { useState } from 'react'
import { Check, Lock, GitBranch, KanbanSquare, MessageSquare, FolderOpen, Cloud, Sparkles, Zap, AlertTriangle, ShieldCheck, Mic, ArrowRight, RotateCcw } from 'lucide-react'
import { SOURCES, MEMORY_QUESTIONS } from '../data'
import { Card, Badge, Button, Thinking, Progress, useSequence, Radar } from '../ui'

const STYLES = [
  { id: 'directo', name: 'Directo y técnico', sample: 'Falla por timeout en el retry #3. Fix: commit 84a + Guía Seguridad v3, sección 4. Sin cambios en prod sin PR.' },
  { id: 'ejecutivo', name: 'Diplomático y ejecutivo', sample: 'Buen hallazgo. La causa fue un timeout ya identificado; el estándar aprobado está en la Guía de Seguridad v3. Te dejo los enlaces para avanzar.' },
  { id: 'mentor', name: 'Didáctico (Mentoría)', sample: 'Veámoslo juntos: el webhook reintentó 3 veces y agotó el timeout. Abre el commit 84a y compáralo con la sección 4 de la guía; verás el patrón.' },
]

const ICONS = { github: GitBranch, clickup: KanbanSquare, slack: MessageSquare, drive: FolderOpen, aws: Cloud }

const RADAR = [
  ['Arquitectura Cloud', 88], ['Microservicios', 92], ['Backend', 95],
  ['Liderazgo Técnico', 85], ['Negociación', 64], ['Resolución de Crisis', 90],
]

function Toggle({ on, locked, onChange, label, hint }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-zinc-800 p-3">
      <div>
        <p className="text-sm">{label}</p>
        <p className={`text-sm ${locked ? 'text-amber-300' : on ? 'text-emerald-400' : 'text-zinc-400'}`}>{locked ? `Bloqueado · ${hint}` : hint}</p>
      </div>
      <button role="switch" aria-checked={on} aria-label={label} disabled={locked} onClick={onChange}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${locked ? 'bg-amber-500/20' : on ? 'bg-emerald-500' : 'bg-zinc-700'}`}>
        {locked ? <Lock className="absolute left-1/2 top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 text-amber-300" /> :
          <span className={`absolute top-0.5 size-5 rounded-full bg-white transition-all ${on ? 'left-5.5' : 'left-0.5'}`} />}
      </button>
    </div>
  )
}

export default function Onboarding({ model }) {
  const [step, setStep] = useState(0)
  const [style, setStyle] = useState('directo')
  const [auto, setAuto] = useState({ dudas: true, delegar: true })
  const [answered, setAnswered] = useState({})
  const [connected, setConnected] = useState(['github', 'clickup', 'slack'])
  const sync = useSequence(connected.length + 1, 700)

  const indexed = SOURCES.filter((s) => connected.includes(s.id)).slice(0, Math.max(0, sync.step)).reduce((n, s) => n + s.docs, 0)
  const steps = ['Entrevista de rol y memoria', 'Mapeo de fuentes', 'Activación y briefing']

  return (
    <div id="tour-onboarding" className="space-y-6 rounded-xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Configura tu Clon virtual</h1>
          <p className="mt-2 text-zinc-400">Mateo · Tech Lead de Ingeniería · Primer día en la empresa</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neural"><Sparkles className="size-3" /> Procesando con {model.name}</Badge>
          {step === 0 && <Button onClick={() => setStep(1)}>Continuar a fuentes <ArrowRight className="size-4" /></Button>}
        </div>
      </div>

      <ol className="grid grid-cols-3 gap-2">
        {steps.map((s, i) => (
          <li key={s}>
            <button onClick={() => setStep(i)} className={`w-full rounded-lg border p-3 text-left transition ${i === step ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-zinc-800 hover:border-zinc-700'}`}>
              <span className={`flex size-6 items-center justify-center rounded-full text-xs font-semibold ${i < step ? 'bg-emerald-500 text-zinc-950' : i === step ? 'bg-emerald-500/20 text-emerald-300' : 'bg-zinc-800 text-zinc-400'}`}>
                {i < step ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span className="mt-2 block text-xs text-zinc-300 sm:text-sm">{s}</span>
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="rise grid gap-4 lg:grid-cols-2">
          <Card className="space-y-5 p-5">
            <div>
              <label className="text-sm font-medium text-zinc-400" htmlFor="area">Área</label>
              <select id="area" className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-ink px-3 py-2 text-sm">
                <option>Ingeniería &amp; Desarrollo</option>
                <option>Operaciones &amp; Producto</option>
                <option>Ventas &amp; Clientes</option>
              </select>
            </div>
            <fieldset>
              <legend className="text-sm font-medium text-zinc-400">Estilo de comunicación del Clon</legend>
              <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
                {STYLES.map((s) => (
                  <button key={s.id} onClick={() => setStyle(s.id)} aria-pressed={style === s.id}
                    className={`rounded-lg border p-3 text-left text-sm transition ${style === s.id ? 'border-violet-500/60 bg-violet-500/10 text-violet-200' : 'border-zinc-800 text-zinc-400 hover:border-zinc-700'}`}>
                    {s.name}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="space-y-2">
              <p className="text-sm font-medium text-zinc-400">Nivel de autonomía del Agente</p>
              <Toggle label="Responder dudas técnicas solo" on={auto.dudas} hint={auto.dudas ? 'Activado' : 'Desactivado'} onChange={() => setAuto({ ...auto, dudas: !auto.dudas })} />
              <Toggle label="Sugerir delegaciones" on={auto.delegar} hint={auto.delegar ? 'Activado' : 'Desactivado'} onChange={() => setAuto({ ...auto, delegar: !auto.delegar })} />
              <Toggle label="Aprobar cambios en producción" locked hint="Requiere aprobación humana" />
            </div>
          </Card>

          <div className="space-y-4">
            <Card className="p-5">
              <p className="mb-3 flex items-center gap-2 text-sm font-medium"><Mic className="size-4 text-emerald-400" /> Entrevista de memoria tácita</p>
              <p className="mb-4 text-xs text-zinc-400">Lo que no está en ningún repositorio: experiencias, anécdotas y arrepentimientos que forman tu criterio.</p>
              <div className="space-y-3">
                {MEMORY_QUESTIONS.map((m) => (
                  <div key={m.id} className="rounded-lg border border-zinc-800 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Badge tone="neural">{m.label}</Badge>
                        <p className="mt-1.5 text-sm text-zinc-300">{m.q}</p>
                      </div>
                      {!answered[m.id] && <Button variant="ghost" className="shrink-0 !px-2.5 !py-1 text-xs" onClick={() => setAnswered({ ...answered, [m.id]: true })}>Responder</Button>}
                    </div>
                    {answered[m.id] && <p className="rise mt-2 rounded-md bg-emerald-500/5 p-2 text-sm text-emerald-200/90">“{m.a}” <Check className="inline size-3.5 text-emerald-400" /></p>}
                  </div>
                ))}
              </div>
            </Card>
            <Card className="p-5">
              <p className="text-sm font-medium text-zinc-400">Vista previa: así respondería tu Clon</p>
              <p key={style} className="rise mt-2 text-sm text-zinc-200">{STYLES.find((s) => s.id === style).sample}</p>
            </Card>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="rise space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {SOURCES.map((s) => {
              const Icon = ICONS[s.id]
              const on = connected.includes(s.id)
              return (
                <button key={s.id} disabled={sync.step >= 0} aria-pressed={on}
                  onClick={() => setConnected(on ? connected.filter((x) => x !== s.id) : [...connected, s.id])}
                  className={`rounded-xl border p-4 text-left transition ${on ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-zinc-800 bg-panel hover:border-zinc-700'}`}>
                  <div className="flex items-center justify-between">
                    <Icon className={`size-5 ${on ? 'text-emerald-400' : 'text-zinc-400'}`} />
                    {on ? <Badge tone="mint"><Check className="size-3" />Conectado</Badge> : <Badge>Conectar</Badge>}
                  </div>
                  <p className="mt-3 text-sm font-medium">{s.name}</p>
                  <p className="text-xs text-zinc-400">{s.detail}</p>
                </button>
              )
            })}
          </div>

          <Card className="p-5">
            {sync.step < 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-zinc-400">{connected.length} fuentes seleccionadas · OAuth de solo lectura</p>
                <Button disabled={!connected.length} onClick={sync.start}><Zap className="size-4" />Sincronizar memoria</Button>
              </div>
            )}
            {sync.step >= 0 && (
              <div className="space-y-4">
                {!sync.done ? <Thinking text="Indexando nodos y documentos en el grafo del Segundo Cerebro..." /> : <p className="flex items-center gap-2 text-sm text-emerald-400"><Check className="size-4" />Memoria sincronizada</p>}
                <Progress value={Math.round((Math.min(sync.step, connected.length) / connected.length) * 100)} />
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div><p className="text-2xl font-semibold tabular-nums">{indexed.toLocaleString('es')}</p><p className="text-xs text-zinc-400">documentos</p></div>
                  <div><p className="text-2xl font-semibold tabular-nums">{Math.round(indexed * 0.37).toLocaleString('es')}</p><p className="text-xs text-zinc-400">nodos de conocimiento</p></div>
                  <div><p className="text-2xl font-semibold tabular-nums">{Math.min(12, Math.round(indexed * 0.0008))}</p><p className="text-xs text-zinc-400">expertos vinculados</p></div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {SOURCES.filter((s) => connected.includes(s.id)).map((s, i) => (
                    <Badge key={s.id} tone={i < sync.step ? 'mint' : 'zinc'}>{i < sync.step ? <Check className="size-3" /> : null}{s.name}</Badge>
                  ))}
                </div>
                {sync.done && (
                  <div className="flex gap-2">
                    <Button onClick={() => setStep(2)}>Activar mi Clon <ArrowRight className="size-4" /></Button>
                    <Button variant="ghost" onClick={sync.reset}><RotateCcw className="size-4" />Reiniciar</Button>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}

      {step === 2 && (
        <div className="rise grid gap-4 lg:grid-cols-[1fr_1.2fr]">
          <Card className="relative overflow-hidden p-5">
            <div className="absolute -right-16 -top-16 size-48 rounded-full bg-violet-500/20 blur-3xl" />
            <div className="relative flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-violet-500 text-lg font-semibold">M</div>
              <div>
                <p className="font-semibold">Clon Virtual de Mateo</p>
                <p className="text-xs text-zinc-400">Tech Lead · Ingeniería · {STYLES.find((s) => s.id === style).name}</p>
              </div>
              <Badge tone="mint" className="ml-auto">● Activo</Badge>
            </div>
            <div className="relative mt-2 flex justify-center"><Radar items={RADAR.map(([l, v], i) => [l, v, i >= 3])} label="Radar de habilidades de Mateo" /></div>
            <div className="relative flex flex-wrap gap-2">
              <Badge tone="mint">Técnicas</Badge><Badge tone="neural">Habilidades blandas</Badge>
              <Badge><ShieldCheck className="size-3" />Prod requiere humano</Badge>
            </div>
          </Card>

          <Card className="p-5">
            <p className="flex items-center gap-2 text-sm font-medium"><Sparkles className="size-4 text-emerald-400" />Briefing del Día 1</p>
            <p className="mt-1 text-xs text-zinc-400">Generado por {model.name} a partir de {connected.length} fuentes</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[['3', 'servicios críticos detectados', 'mint'], ['2', 'cuellos de botella en el Sprint 14', 'amber'], ['4', 'interrupciones ya resueltas por tu Clon', 'neural']].map(([n, t, tone]) => (
                <div key={t} className="rounded-lg border border-zinc-800 p-3">
                  <p className={`text-3xl font-semibold ${tone === 'mint' ? 'text-emerald-400' : tone === 'amber' ? 'text-amber-300' : 'text-violet-300'}`}>{n}</p>
                  <p className="text-xs text-zinc-400">{t}</p>
                </div>
              ))}
            </div>
            <ul className="mt-4 space-y-2 text-sm">
              <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-emerald-400" /><span>Servicios críticos: <b className="font-medium">inventory-webhook</b>, <b className="font-medium">erp-sync</b> y <b className="font-medium">payments-gateway</b>.</span></li>
              <li className="flex gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-300" /><span>Sprint 14: el módulo ERP depende solo de Alberto y hay 3 PRs bloqueados por revisión.</span></li>
              <li className="flex gap-2"><Sparkles className="mt-0.5 size-4 shrink-0 text-violet-300" /><span>Tu Clon respondió 4 dudas en #backend mientras configurabas tu cuenta: <span className="text-emerald-400">≈ 1 h de foco protegido</span>.</span></li>
            </ul>
            <p className="mt-4 rounded-lg bg-zinc-900 p-3 text-xs text-zinc-400">Mientras configurabas tu Clon, tu memoria tácita ya quedó guardada: {Object.keys(answered).length}/3 respuestas de la entrevista.</p>
          </Card>
        </div>
      )}
    </div>
  )
}
