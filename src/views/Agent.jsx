import { useState } from 'react'
import { Shield, Users, BarChart3, Check, Play, RotateCcw, MessageSquare, GitBranch, FolderOpen, Network, Gauge, PenLine, Copy, Send, AlertTriangle, Clock, Cpu } from 'lucide-react'
import { Card, Badge, Button, Thinking, Progress, useSequence, useTypewriter, SpeakButton } from '../ui'

const CASES = [
  {
    id: 'shield', icon: Shield, title: 'Escudo anti-interrupciones', subtitle: 'El Clon responde por ti',
    who: 'Dev Junior · #backend en Slack',
    trigger: '¿Por qué falló el webhook de inventario ayer y cuál es el estándar aprobado para corregirlo?',
    steps: [
      [MessageSquare, 'Clon de Mateo intercepta el mensaje en Slack'],
      [GitBranch, 'Consultando GitHub · Commit #84a'],
      [FolderOpen, 'Consultando Google Drive · Guía Seguridad v3'],
      [PenLine, 'Redactando en el tono configurado de Mateo'],
    ],
    sources: ['GitHub · Commit #84a', 'Drive · Guía Seguridad v3 §4'],
    output: `Hola, buena pregunta. El webhook de inventario falló ayer a las 18:42 por un timeout en el tercer reintento: el proveedor tardó 31 s y nuestro límite es 30 s.

El estándar aprobado (Guía de Seguridad v3, §4):
1. Reintentos con backoff exponencial (máx. 3).
2. Idempotency-Key obligatoria en cada llamada.
3. Nada a producción sin PR revisado.

El fix de referencia está en el commit #84a. Úsalo como plantilla y etiquétame en el PR.`,
  },
  {
    id: 'delegate', icon: Users, title: 'Delegación inteligente', subtitle: 'Por talento y soft skills',
    who: 'Mateo · Tech Lead',
    trigger: 'Tengo un cuello de botella con el módulo de sincronización ERP y necesito alguien que negocie el ajuste con Operaciones sin frenar el release.',
    steps: [
      [Network, 'Leyendo el Mapa de Talento'],
      [Gauge, 'Calculando carga cognitiva del equipo hoy'],
      [Users, 'Cruzando contexto técnico ERP + habilidades blandas'],
      [PenLine, 'Generando Brief de Contexto y Mensaje de Traspaso'],
    ],
    sources: ['Mapa de Talento', 'ClickUp · Sprint 14', 'Slack · #operaciones'],
    output: `Brief de contexto · Sincronización ERP (Sprint 14)

Problema: el corte de inventario del ERP corre a las 18:00 y choca con el job de sincronización; el 3 % de los pedidos queda con stock desfasado.
Propuesta: mover el corte a las 22:00 con guardia asignada.
Plazo: acuerdo antes del jueves para no frenar el release.

Mensaje de traspaso:
"Alberto, Mariannys: les paso el ajuste del corte ERP. Alberto, tú tienes el contexto del job en AWS; Mariannys, tú conoces cómo trabaja Operaciones. Les dejo el brief y quedo de respaldo. ¡Gracias por tomarlo!"`,
  },
  {
    id: 'exec', icon: BarChart3, title: 'Copiloto ejecutivo', subtitle: 'Dashboard de riesgo al instante',
    who: 'Mateo · Tech Lead',
    trigger: 'Arma un reporte ejecutivo para Dirección explicando el retraso de 2 días en el release sin sonar defensivo y muestra qué módulos tienen riesgo de depender de una sola persona.',
    steps: [
      [BarChart3, 'Leyendo el Sprint 14 en ClickUp'],
      [AlertTriangle, 'Detectando módulos con Bus Factor = 1'],
      [PenLine, 'Ajustando el tono: soluciones y fechas, sin defensividad'],
      [Check, 'Componiendo dashboard y borrador'],
    ],
    sources: ['ClickUp · Sprint 14', 'GitHub · autores por módulo', 'Mapa de Talento'],
    output: `Asunto: Release 2.4 · Nueva fecha y plan

Equipo de Dirección:

El release 2.4 saldrá el jueves 3 de diciembre, dos días después de lo previsto. Elegimos proteger la calidad de la sincronización ERP, que afecta directamente al inventario de los clientes.

Qué ya está resuelto: 86 % del sprint completado y el fix del webhook en revisión.
Qué haremos: Mariannys y Alberto cierran el ajuste con Operaciones antes del miércoles.
Qué aprendimos: dos módulos dependen de una sola persona; esta semana documentamos ambos y activamos sus Clones para reducir ese riesgo.

Quedo atento a cualquier pregunta.
Mateo`,
  },
]

const MODEL_STATS = { claude: '1.8 s · 2.1k tokens', gemini: '1.5 s · 2.4k tokens', proxy: '2–5 s · ruta automática' }

function Delegation({ approved, onApprove }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {[
        { n: 'Alberto', c: '#8b5cf6', why: 'Contexto técnico AWS del job ERP al 92 %', load: 54 },
        { n: 'Mariannys', c: '#f59e0b', why: 'Alta negociación con Operaciones y baja saturación hoy', load: 31 },
      ].map((p) => (
        <div key={p.n} className="rise rounded-lg border border-zinc-800 p-3">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-full text-sm font-semibold text-zinc-950" style={{ background: p.c }}>{p.n[0]}</span>
            <p className="font-medium">{p.n}</p>
            <Badge tone="mint" className="ml-auto">Recomendado</Badge>
          </div>
          <p className="mt-2 text-xs text-zinc-400">{p.why}</p>
          <div className="mt-2 flex items-center gap-2 text-xs text-zinc-400"><span className="shrink-0">Carga {p.load}%</span><Progress value={p.load} /></div>
        </div>
      ))}
      <div className="sm:col-span-2">
        {approved
          ? <Badge tone="mint" className="!py-1.5"><Check className="size-3.5" />Delegado · brief enviado a Alberto y Mariannys · 40 min ahorrados</Badge>
          : <Button onClick={onApprove}><Send className="size-4" />Aprobar y delegar en 1 clic</Button>}
      </div>
    </div>
  )
}

function Dashboard() {
  const mods = [['Webhook inventario', 92], ['Sincronización ERP', 64], ['Pasarela de pagos', 100], ['Design System v2', 81]]
  return (
    <div className="grid gap-3 sm:grid-cols-[1.3fr_1fr]">
      <div className="rise space-y-2.5 rounded-lg border border-zinc-800 p-3">
        <div className="flex justify-between text-xs"><span className="text-zinc-400">Sprint 14</span><span className="font-medium text-emerald-400">86 % completado</span></div>
        {mods.map(([m, v]) => (
          <div key={m}>
            <div className="mb-1 flex justify-between text-xs"><span>{m}</span><span className="tabular-nums text-zinc-400">{v}%</span></div>
            <Progress value={v} color={v < 70 ? '#f59e0b' : '#10b981'} />
          </div>
        ))}
      </div>
      <div className="rise space-y-2">
        <p className="text-sm font-medium text-zinc-400">Alerta Bus Factor</p>
        {[['Webhook inventario', 'Solo Mateo'], ['Pipeline AWS', 'Solo Alberto']].map(([m, p]) => (
          <div key={m} className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/5 p-2.5 text-sm">
            <AlertTriangle className="size-4 shrink-0 text-rose-300" />
            <div><p className="text-rose-100">{m}</p><p className="text-xs text-rose-300/80">Bus Factor 1 · {p}</p></div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Agent({ model }) {
  const [caseId, setCaseId] = useState('shield')
  const [approved, setApproved] = useState(false)
  const [copied, setCopied] = useState(false)
  const c = CASES.find((x) => x.id === caseId)
  const run = useSequence(c.steps.length, 850)
  const text = useTypewriter(c.output, run.done)

  const pick = (id) => { setCaseId(id); run.reset(); setApproved(false); setCopied(false) }
  const copy = () => navigator.clipboard?.writeText(c.output).then(() => setCopied(true))

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Agente gestor en acción</h1>
        <p className="mt-2 text-zinc-400">Tres casos de uso diarios. Responde con fuente, y nada sale sin tu sí.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div id="tour-cases" className="space-y-2 rounded-xl">
          {CASES.map(({ id, icon: Icon, title, subtitle }, i) => (
            <button key={id} onClick={() => pick(id)} aria-pressed={caseId === id}
              className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition ${caseId === id ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-zinc-800 bg-panel hover:border-zinc-700'}`}>
              <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${caseId === id ? 'bg-emerald-500 text-zinc-950' : 'bg-zinc-800 text-zinc-400'}`}><Icon className="size-4" /></span>
              <span>
                <span className="block text-sm text-zinc-400">Caso {i + 1}</span>
                <span className="block text-base font-semibold">{title}</span>
                <span className="block text-sm text-zinc-400">{subtitle}</span>
              </span>
            </button>
          ))}
        </div>

        <Card className="p-6">
          <div className="flex flex-wrap items-center gap-2 border-b border-zinc-800 pb-4 text-sm">
            <span className="size-2 rounded-full" style={{ background: model.color }} />
            <span className="font-medium">{model.name}</span>
            {run.done && <span className="text-zinc-400">{MODEL_STATS[model.id]}</span>}
            <Badge tone="neural" className="ml-auto"><Cpu className="size-3" />Memoria del Segundo Cerebro</Badge>
          </div>

          <div className="mt-5 flex gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-sm font-semibold text-zinc-300">{c.who[0]}</span>
            <div>
              <p className="text-sm text-zinc-400">{c.who}</p>
              <p className="mt-1 rounded-2xl rounded-tl-md bg-zinc-800/80 px-4 py-3 leading-relaxed text-zinc-100">{c.trigger}</p>
            </div>
          </div>

          <p className="mt-6 text-sm font-medium text-zinc-400">{run.step < 0 ? 'Lo que hará el Clon' : run.done ? 'Listo' : 'Trabajando…'}</p>
          <ol className="mt-3 space-y-0">
            {c.steps.map(([Icon, label], i) => {
              const done = run.step > i || run.done, active = run.step === i && !run.done
              return (
                <li key={label} className="relative flex items-center gap-3 pb-3 last:pb-0">
                  {i < c.steps.length - 1 && <span className={`absolute left-[13px] top-7 h-[calc(100%-16px)] w-px ${done ? 'bg-emerald-500/50' : 'bg-zinc-800'}`} aria-hidden />}
                  <span className={`relative flex size-7 shrink-0 items-center justify-center rounded-full border ${done ? 'border-emerald-500 bg-emerald-500 text-zinc-950' : active ? 'border-violet-400 text-violet-300' : 'border-zinc-700 text-zinc-500'}`}>
                    {done ? <Check className="size-3.5" /> : <Icon className={`size-3.5 ${active ? 'animate-pulse' : ''}`} />}
                  </span>
                  <span className={`text-sm ${done ? 'text-zinc-300' : active ? 'font-medium text-zinc-50' : 'text-zinc-400'}`}>{label}</span>
                </li>
              )
            })}
          </ol>
          {run.step < 0 && <Button className="mt-6 min-h-11 px-5 text-base" onClick={run.start}><Play className="size-5" />Ejecutar caso</Button>}
          {run.step >= 0 && !run.done && <div className="mt-3"><Thinking text={`Consultando grafo de memoria en Mycelium con ${model.name}...`} /></div>}

          {run.done && (
            <div className="mt-5 space-y-4">
              {caseId === 'delegate' && <Delegation approved={approved} onApprove={() => setApproved(true)} />}
              {caseId === 'exec' && <Dashboard />}
              <div className="rounded-lg border border-zinc-800 bg-ink p-4">
                <p className="mb-2 text-sm font-medium text-zinc-400">{caseId === 'shield' ? 'Respuesta del Clon de Mateo' : caseId === 'delegate' ? 'Brief + Mensaje de Traspaso' : 'Borrador de comunicado ejecutivo'}</p>
                <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-zinc-200">{text}<span className="animate-pulse text-emerald-400">{text.length < c.output.length ? '▍' : ''}</span></pre>
                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-zinc-800 pt-3">
                  <span className="text-xs text-zinc-400">Fuentes:</span>
                  {c.sources.map((s) => <Badge key={s} tone="mint">{s}</Badge>)}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {caseId === 'shield' && <Badge tone="mint" className="!py-1.5"><Clock className="size-3.5" />Resuelto sin interrumpir tu foco (15 min ahorrados)</Badge>}
                {caseId === 'exec' && <Button variant="ghost" onClick={copy}>{copied ? <Check className="size-4" /> : <Copy className="size-4" />}{copied ? 'Copiado' : 'Copiar borrador'}</Button>}
                {caseId === 'exec' && <Button variant="neural" disabled={approved} onClick={() => setApproved(true)}>{approved ? <Check className="size-4" /> : <Send className="size-4" />}{approved ? 'Enviado a Dirección' : 'Enviar a Dirección'}</Button>}
                <SpeakButton text={c.output} label="Escuchar al Clon" />
                <Button variant="ghost" onClick={run.reset}><RotateCcw className="size-4" />Repetir</Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
