import { useState } from 'react'
import { GitBranch, KanbanSquare, MessageSquare, FolderOpen, X, Send, AlertTriangle, Brain, Clock } from 'lucide-react'
import { PEOPLE, SOURCES } from '../data'
import { Card, Badge, Button, Thinking, Progress, loadColor, SpeakButton } from '../ui'

const MAP_SOURCES = SOURCES.filter((s) => s.id !== 'aws')
const ICONS = { github: GitBranch, clickup: KanbanSquare, slack: MessageSquare, drive: FolderOpen }
const FILTERS = [
  { id: 'all', label: 'Todos los nodos' },
  { id: 'tech', label: 'Por conocimiento técnico' },
  { id: 'soft', label: 'Por habilidades blandas' },
  { id: 'bus', label: 'Riesgo de bus factor (silos críticos)' },
]

const sy = (i) => 70 + i * 107
const cy = (i) => 60 + i * 112

function ClonePanel({ person, model, onClose }) {
  const [q, setQ] = useState('')
  const [state, setState] = useState('idle') // idle | thinking | done
  const ask = (e) => {
    e.preventDefault()
    if (!q.trim()) return
    setState('thinking')
    setTimeout(() => setState('done'), 1400)
  }
  return (
    <Card className="rise h-full p-5">
      <div className="flex items-start gap-3">
        <div className="flex size-11 items-center justify-center rounded-full font-semibold text-zinc-950" style={{ background: person.color }}>{person.name[0]}</div>
        <div className="flex-1">
          <p className="font-semibold">Clon de {person.name}</p>
          <p className="text-xs text-zinc-400">{person.role} · {person.area}</p>
        </div>
        <button onClick={onClose} aria-label="Cerrar panel" className="text-zinc-400 hover:text-zinc-200"><X className="size-4" /></button>
      </div>

      <div className="mt-5 space-y-4">
        <div>
          <p className="mb-1.5 text-sm font-medium text-zinc-400">Qué sabe</p>
          <div className="flex flex-wrap gap-1.5">{person.tech.map((t) => <Badge key={t} tone="mint">{t}</Badge>)}</div>
        </div>
        <div>
          <p className="mb-1.5 text-sm font-medium text-zinc-400">Habilidades blandas</p>
          <div className="flex flex-wrap gap-1.5">{person.soft.map((t) => <Badge key={t} tone="neural">{t}</Badge>)}</div>
        </div>
        <div>
          <div className="mb-1.5 flex justify-between text-xs"><span className="text-zinc-400">Carga cognitiva actual</span><span className="font-medium" style={{ color: loadColor(person.load) }}>{person.load}%</span></div>
          <Progress value={person.load} color={loadColor(person.load)} />
        </div>
        {person.silo && (
          <p className="flex gap-2 rounded-lg border border-rose-500/30 bg-rose-500/5 p-2.5 text-xs text-rose-200"><AlertTriangle className="size-4 shrink-0" />Silo crítico: es la única persona que domina «{person.silo}».</p>
        )}
      </div>

      <form onSubmit={ask} className="mt-5 space-y-3 border-t border-zinc-800 pt-4">
        <label htmlFor="ask" className="text-sm font-medium">Consultar a su Clon</label>
        <div className="flex gap-2">
          <input id="ask" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Pregúntale a ${person.name}...`}
            className="min-w-0 flex-1 rounded-lg border border-zinc-800 bg-ink px-3 py-2 text-sm placeholder:text-zinc-500 focus:border-emerald-500/60 focus:outline-none" />
          <Button type="submit" aria-label="Enviar pregunta"><Send className="size-4" /></Button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['¿Cuál es el estándar aprobado?', '¿Qué no debo tocar?'].map((s) => (
            <button type="button" key={s} onClick={() => setQ(s)} className="rounded-md border border-zinc-800 px-2 py-1 text-xs text-zinc-400 hover:text-zinc-200">{s}</button>
          ))}
        </div>
        {state === 'thinking' && <Thinking text={`Consultando grafo de memoria con ${model.name}...`} />}
        {state === 'done' && (
          <div className="rise rounded-lg bg-zinc-900 p-3 text-sm">
            <p className="text-zinc-200">{person.sample}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge tone="mint"><Clock className="size-3" />{person.name} no fue interrumpido</Badge>
              <Badge>Fuentes: {person.sources.slice(0, 2).join(' + ')}</Badge>
              <SpeakButton text={person.sample} compact />
            </div>
          </div>
        )}
      </form>
    </Card>
  )
}

export default function TalentMap({ model }) {
  const [filter, setFilter] = useState('all')
  const [sel, setSel] = useState(null)
  const [hovered, setHovered] = useState(null)
  const person = PEOPLE.find((p) => p.id === sel)
  const focus = sel || hovered

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Mapa de talento y memoria</h1>
        <p className="mt-2 text-zinc-400">Dónde vive cada dato y quién lo domina. Haz clic en un Clon para consultarlo.</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filtros del mapa">
        {FILTERS.map((f) => (
          <button key={f.id} role="tab" aria-selected={filter === f.id} onClick={() => setFilter(f.id)}
            className={`shrink-0 min-h-10 rounded-full border px-4 text-sm transition ${filter === f.id ? (f.id === 'bus' ? 'border-rose-500/50 bg-rose-500/10 text-rose-200' : 'border-zinc-100 bg-zinc-100 font-medium text-zinc-900') : 'border-zinc-800 text-zinc-400 hover:text-zinc-200'}`}>
            {f.label}
          </button>
        ))}
      </div>

      <div className={`grid gap-4 ${person ? 'lg:grid-cols-[1fr_360px]' : ''}`}>
        <Card id="tour-graph" className="overflow-hidden p-2">
          <svg viewBox="0 0 900 460" className="w-full" role="img" aria-label="Grafo de fuentes de datos y clones virtuales">
            <defs>
              <radialGradient id="hub"><stop offset="0" stopColor="#8b5cf6" stopOpacity=".35" /><stop offset="1" stopColor="#8b5cf6" stopOpacity="0" /></radialGradient>
            </defs>
            <circle cx="380" cy="230" r="150" fill="url(#hub)" />
            <text x="380" y="226" textAnchor="middle" fontSize="15" fontWeight="600" fill="#c4b5fd">Segundo Cerebro</text>
            <text x="380" y="245" textAnchor="middle" fontSize="12" fill="#a1a1aa">grafo de memoria</text>

            {PEOPLE.map((p, pi) => p.sources.filter((s) => ICONS[s]).map((s) => {
              const si = MAP_SOURCES.findIndex((x) => x.id === s)
              const risky = filter === 'bus' && p.silo
              const inFocus = focus ? focus === p.id : risky
              const dim = (filter === 'bus' && !p.silo) || (focus && focus !== p.id)
              const opacity = dim ? 0.06 : inFocus ? 0.78 : 0.2
              const width = dim ? 1 : inFocus ? (risky ? 2.4 : 2) : 1.15
              return (
                <path key={p.id + s} d={`M200 ${sy(si)} C 380 ${sy(si)}, 380 ${cy(pi)}, 580 ${cy(pi)}`} fill="none"
                  stroke={risky ? '#f43f5e' : p.color} strokeOpacity={opacity} strokeWidth={width}
                  className={dim ? 'transition-opacity duration-200' : 'flow transition-opacity duration-200'} />
              )
            }))}

            {MAP_SOURCES.map((s, i) => (
              <g key={s.id}>
                <rect x="40" y={sy(i) - 22} width="160" height="44" rx="10" fill="#18181b" stroke="#3f3f46" />
                <text x="58" y={sy(i) - 2} fontSize="13" fill="#e4e4e7">{s.name}</text>
                <text x="58" y={sy(i) + 13} fontSize="12" fill="#a1a1aa">{s.detail}</text>
              </g>
            ))}

            {PEOPLE.map((p, i) => {
              const y = cy(i)
              const dim = (filter === 'bus' && !p.silo) || (focus && focus !== p.id)
              const tags = filter === 'soft' ? p.soft : filter === 'tech' ? p.tech.slice(0, 3) : filter === 'bus' && p.silo ? [`Silo: ${p.silo}`] : [p.role]
              return (
                <g key={p.id} onClick={() => setSel(sel === p.id ? null : p.id)} onKeyDown={(e) => e.key === 'Enter' && setSel(sel === p.id ? null : p.id)}
                  onMouseEnter={() => setHovered(p.id)} onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(p.id)} onBlur={() => setHovered(null)}
                  tabIndex={0} role="button"
                  aria-label={`Abrir Clon de ${p.name}`} className="cursor-pointer outline-none transition-opacity duration-200" opacity={dim ? 0.35 : 1}>
                  {sel === p.id && <circle cx="606" cy={y} r="36" fill="none" stroke={p.color} strokeOpacity=".5" />}
                  {filter === 'bus' && p.silo && <circle cx="606" cy={y} r="34" fill="none" stroke="#f43f5e" strokeDasharray="4 4" className="flow" />}
                  <circle cx="606" cy={y} r="26" fill="#18181b" stroke={p.color} strokeWidth="2" />
                  <text x="606" y={y + 5} textAnchor="middle" fontSize="15" fontWeight="600" fill={p.color}>{p.name[0]}</text>
                  <text x="648" y={y - 8} fontSize="14" fontWeight="600" fill="#f4f4f5">Clon de {p.name}</text>
                  <text x="648" y={y + 10} fontSize="12.5" fill={filter === 'soft' ? '#c4b5fd' : filter === 'bus' && p.silo ? '#fda4af' : filter === 'tech' ? '#6ee7b7' : '#a1a1aa'}>
                    {tags.join(' · ')}
                  </text>
                  <text x="648" y={y + 25} fontSize="12" fill={loadColor(p.load)}>Carga cognitiva {p.load}%</text>
                </g>
              )
            })}
          </svg>
          {filter === 'bus' && (
            <p className="rise m-3 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/5 p-3 text-sm text-rose-200">
              <AlertTriangle className="size-4 shrink-0" />2 silos críticos: «Webhook de inventario» (solo Mateo) y «Pipeline de despliegue AWS» (solo Alberto). Sus Clones ya cubren el {72}% de las consultas.
            </p>
          )}
        </Card>

        {person ? <ClonePanel key={person.id} person={person} model={model} onClose={() => setSel(null)} /> : (
          <p className="flex items-center gap-2 text-sm text-zinc-400"><Brain className="size-4" />Selecciona un Clon del mapa para ver qué sabe y consultarlo.</p>
        )}
      </div>
    </div>
  )
}
