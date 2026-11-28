import { MessageCircleQuestion, Presentation, Sprout, AlertTriangle, ArrowRight, Clock } from 'lucide-react'
import { MEMORY_TYPES, indicatorStatus } from '../../brain'

const TYPES = ['conocimiento', 'experiencia', 'anecdota', 'arrepentimiento', 'criterio']
const COLOR = { conocimiento: '#10B981', experiencia: '#8B5CF6', anecdota: '#F59E0B', arrepentimiento: '#F43F5E', criterio: '#A1A1AA' }

// La red de hifas: de ti salen filamentos hacia cada tipo de memoria; el grosor del nodo es cuánto sabe tu Clon.
function Network({ brain, go }) {
  const cx = 320, cy = 190
  const nodes = TYPES.map((t, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / TYPES.length + 0.32
    const n = brain.memories.filter((m) => m.type === t).length
    return { t, n, x: cx + Math.cos(a) * 225, y: cy + Math.sin(a) * 135, a }
  })
  const initial = brain.profile.name[0].toUpperCase()
  return (
    <svg viewBox="0 0 640 380" className="w-full" role="img" aria-label={`Red de memoria: ${nodes.map((n) => `${n.n} de ${MEMORY_TYPES[n.t].label.toLowerCase()}`).join(', ')}`}>
      <defs>
        <radialGradient id="core"><stop offset="0" stopColor="#10B981" /><stop offset="1" stopColor="#7C3AED" /></radialGradient>
        <radialGradient id="halo"><stop offset="0" stopColor="#8B5CF6" stopOpacity=".28" /><stop offset="1" stopColor="#8B5CF6" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r="150" fill="url(#halo)" />
      {nodes.map(({ t, n, x, y, a }, i) => {
        const bend = i % 2 ? 40 : -40
        const mx = (cx + x) / 2 + Math.cos(a + Math.PI / 2) * bend, my = (cy + y) / 2 + Math.sin(a + Math.PI / 2) * bend
        const empty = n === 0
        return (
          <g key={t}>
            <path d={`M${cx} ${cy} Q${mx} ${my} ${x} ${y}`} pathLength="1" fill="none" stroke={COLOR[t]} strokeWidth={empty ? 1.2 : 1.6 + Math.min(n, 12) * 0.25}
              strokeOpacity={empty ? 0.35 : 0.75} strokeDasharray={empty ? '0.02 0.02' : undefined} className={empty ? '' : 'grow'} style={{ animationDelay: `${i * 90}ms` }} />
            {!empty && [0.6, -0.6].map((d) => (
              <path key={d} d={`M${x} ${y} q${Math.cos(a + d) * 34} ${Math.sin(a + d) * 34} ${Math.cos(a + d * 1.4) * 52} ${Math.sin(a + d * 1.4) * 44}`} pathLength="1" fill="none" stroke={COLOR[t]} strokeWidth="1" strokeOpacity=".35" className="grow" style={{ animationDelay: `${400 + i * 90}ms` }} />
            ))}
          </g>
        )
      })}
      {nodes.map(({ t, n, x, y }) => {
        const r = n ? 9 + Math.sqrt(n) * 4.5 : 9
        const below = y > cy
        return (
          <g key={t} role="link" tabIndex={0} aria-label={`${MEMORY_TYPES[t].label}: ${n}. Abrir memoria`} className="cursor-pointer outline-none [&:focus-visible>circle]:stroke-white"
            onClick={() => go('memoria')} onKeyDown={(e) => e.key === 'Enter' && go('memoria')}>
            <circle cx={x} cy={y} r={n ? r : 14} fill={n ? COLOR[t] : '#2a0f16'} fillOpacity={n ? 0.9 : 1} stroke={n ? COLOR[t] : '#FB7185'} strokeWidth={n ? 2 : 2.5} strokeDasharray={n ? undefined : '4 3'} />
            <text className="max-sm:hidden" x={x} y={below ? y + r + 22 : y - r - 26} textAnchor="middle" fontSize="18" fontWeight="600" fill="#F4F4F5">{MEMORY_TYPES[t].label}</text>
            <text className="max-sm:hidden" x={x} y={below ? y + r + 42 : y - r - 7} textAnchor="middle" fontSize="15" fill={n ? '#D4D4D8' : '#FBBF24'}>{n ? `${n} ${n === 1 ? 'memoria' : 'memorias'}` : 'falta: cuéntaselo'}</text>
          </g>
        )
      })}
      <circle cx={cx} cy={cy} r="38" fill="url(#core)" />
      <text x={cx} y={cy + 9} textAnchor="middle" fontSize="28" fontWeight="700" fill="#fff">{initial}</text>
    </svg>
  )
}

export default function Home({ brain, go }) {
  const first = brain.profile.name.split(' ')[0]
  const gaps = [...brain.skills].filter((s) => s.target > s.level).sort((a, b) => (b.target - b.level) - (a.target - a.level) || (a.kind === 'blanda' ? -1 : 1) - (b.kind === 'blanda' ? -1 : 1)) // a igual brecha, primero las blandas
  const missing = TYPES.filter((t) => !brain.memories.some((m) => m.type === t))
  const alerts = brain.indicators.filter((i) => indicatorStatus(i) === 'alerta')
  const pending = brain.indicators.filter((i) => indicatorStatus(i) === 'sin-datos')
  const last = brain.memories.map((m) => m.date).sort().at(-1)
  const stale = last && (Date.now() - new Date(last)) / 864e5 > 7

  const todo = [
    ...alerts.map((i) => ({ icon: AlertTriangle, tone: 'text-rose-300', text: `${i.name} está fuera del umbral (${i.history.at(-1).v}${i.unit}).`, cta: 'Revisar', to: 'monitorear' })),
    ...gaps.slice(0, 2).map((s) => ({ icon: Sprout, tone: 'text-amber-300', text: `${s.name}: estás en ${s.level} de 5 y tu meta es ${s.target}.`, cta: s.plan ? 'Ver mi plan' : 'Crear plan', to: 'crecer' })),
    ...missing.slice(0, 2).map((t) => ({ icon: MessageCircleQuestion, tone: 'text-violet-300', text: `Tu Clon todavía no tiene memorias de tipo «${MEMORY_TYPES[t].label.toLowerCase()}».`, cta: 'Contársela', to: 'memoria' })),
    ...pending.slice(0, 1).map((i) => ({ icon: Clock, tone: 'text-zinc-400', text: `${i.name} no tiene datos todavía.`, cta: 'Registrar', to: 'monitorear' })),
    ...(stale ? [{ icon: Clock, tone: 'text-zinc-400', text: 'Llevas más de una semana sin guardar nada nuevo.', cta: 'Guardar algo', to: 'memoria' }] : []),
  ]

  const intents = [
    { icon: MessageCircleQuestion, title: 'Preguntarle a mi Clon', body: 'Respuestas con lo que sabes, citando la fuente.', to: 'preguntar' },
    { icon: Presentation, title: 'Preparar un mensaje para directivos', body: 'Impacto con tus cifras, sin vender humo.', to: 'comunicar' },
    { icon: Sprout, title: 'Ver mi plan de crecimiento', body: gaps[0] ? `Empieza por ${gaps[0].name}.` : 'Tus habilidades duras y blandas.', to: 'crecer' },
  ]

  return (
    <div id="tour-mybrain" className="space-y-12 rounded-xl">
      <header>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Hola, {first}.</h1>
        <p className="mt-3 max-w-xl text-lg text-zinc-400">Tu Clon conoce {brain.memories.length} memorias tuyas y {brain.skills.length} habilidades. ¿Qué necesitas hoy?</p>
      </header>

      <div className="grid items-center gap-8 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <Network brain={brain} go={go} />
          <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 sm:hidden" aria-hidden="true">
            {TYPES.map((t) => {
              const n = brain.memories.filter((m) => m.type === t).length
              return (
                <li key={t} className="flex items-center gap-2 text-sm">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: n ? COLOR[t] : 'transparent', outline: `2px dashed ${n ? 'transparent' : '#FB7185'}` }} />
                  <span className="text-zinc-200">{MEMORY_TYPES[t].label}</span>
                  <span className={`ml-auto tabular-nums ${n ? 'text-zinc-400' : 'text-amber-300'}`}>{n || 'falta'}</span>
                </li>
              )
            })}
          </ul>
        </div>
        <ul className="space-y-3">
          {intents.map(({ icon: Icon, title, body, to }, i) => (
            <li key={to}>
              <button onClick={() => go(to)} className={`group flex w-full items-center gap-4 rounded-2xl p-5 text-left transition ${i === 0 ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400' : 'border border-zinc-800 bg-panel hover:border-emerald-500/50 hover:bg-zinc-900'}`}>
                <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${i === 0 ? 'bg-zinc-950/15' : 'bg-emerald-500/10 text-emerald-400'}`}><Icon className="size-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className={`block font-semibold ${i === 0 ? 'text-lg' : 'text-zinc-50'}`}>{title}</span>
                  <span className={`block text-sm ${i === 0 ? 'text-zinc-900' : 'text-zinc-400'}`}>{body}</span>
                </span>
                <ArrowRight className={`size-5 transition group-hover:translate-x-0.5 ${i === 0 ? '' : 'text-zinc-400 group-hover:text-emerald-400'}`} />
              </button>
            </li>
          ))}
        </ul>
      </div>

      {todo.length > 0 && (
        <section aria-labelledby="todo">
          <h2 id="todo" className="text-xl font-semibold">Para atender</h2>
          <ul className="mt-4 divide-y divide-zinc-800/80 border-y border-zinc-800/80">
            {todo.map(({ icon: Icon, tone, text, cta, to }) => (
              <li key={text} className="flex items-center gap-3 py-3.5">
                <Icon className={`size-5 shrink-0 ${tone}`} aria-hidden />
                <p className="flex-1 text-zinc-200">{text}</p>
                <button onClick={() => go(to)} className="shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium text-emerald-400 hover:bg-emerald-500/10">{cta}</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
