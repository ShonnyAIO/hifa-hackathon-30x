import { useEffect, useState } from 'react'
import {
  Palette, Cpu, ChevronDown, PlayCircle, X, ArrowRight, ArrowLeft, UserPlus, Network, Bot, ShieldCheck,
  House, MessageCircleQuestion, AudioLines, Presentation, Activity, TrendingUp, Sprout, BookOpen, Ellipsis, Download, Upload, Trash2, Database,
} from 'lucide-react'
import { MODELS } from './data'
import Onboarding from './views/Onboarding'
import TalentMap from './views/TalentMap'
import Agent from './views/Agent'
import Governance from './views/Governance'
import BrandGuide from './views/BrandGuide'
import Setup from './views/brain/Setup'
import Welcome from './views/brain/Welcome'
import Home from './views/brain/Home'
import Ask from './views/brain/Ask'
import Talk from './views/brain/Talk'
import Memory from './views/brain/Memory'
import Communication from './views/brain/Communication'
import Monitoring from './views/brain/Monitoring'
import Trends from './views/brain/Trends'
import Skills from './views/brain/Skills'
import { AISettings } from './views/brain/ai'
import { useAccount, AccountPanel } from './views/brain/Account'
import { Logo } from './Logo'
import { BRAND } from './brand'
import { useBrain, useRoute } from './useBrain'

// Mapa de contenido (Laboratorio 4): "Mi Clon" es el producto; "Demo del reto" cuenta la historia con datos de ejemplo.
const MINE = [
  { id: 'inicio', label: 'Inicio', icon: House, C: Home },
  { id: 'preguntar', label: 'Preguntar', icon: MessageCircleQuestion, C: Ask },
  { id: 'conversar', label: 'Conversar', icon: AudioLines, C: Talk },
  { id: 'comunicar', label: 'Comunicar', icon: Presentation, C: Communication, title: 'Comunicar', sub: 'Convierte lo que quieres decir en un mensaje claro, con tus cifras y sin humo.' },
  { id: 'monitorear', label: 'Monitorear', icon: Activity, C: Monitoring, title: 'Monitorear', sub: 'Tus indicadores y la salud de tu Segundo Cerebro.' },
  { id: 'tendencias', label: 'Tendencias', icon: TrendingUp, C: Trends, title: 'Tendencias', sub: 'Lo que se está moviendo hoy en tus temas.' },
  { id: 'crecer', label: 'Crecer', icon: Sprout, C: Skills, title: 'Crecer', sub: 'Tus habilidades duras y blandas, con un plan para cerrar cada brecha.' },
  { id: 'memoria', label: 'Memoria', icon: BookOpen, C: Memory },
]
const DEMO = [
  { id: 'demo/onboarding', label: 'Onboarding del Clon', icon: UserPlus },
  { id: 'demo/mapa', label: 'Mapa de talento', icon: Network },
  { id: 'demo/agente', label: 'Agente gestor', icon: Bot },
  { id: 'demo/gobernanza', label: 'Gobernanza', icon: ShieldCheck },
]
const BOTTOM = ['inicio', 'preguntar', 'comunicar', 'crecer']

const TOUR = [
  { to: 'demo/onboarding', target: '#tour-model', title: 'Motor IA agnóstico', text: 'La memoria vive en el Segundo Cerebro, no en el proveedor. Cambia de modelo en vivo y todo sigue funcionando.' },
  { to: 'demo/onboarding', target: '#tour-onboarding', title: 'Día 1: nace el Clon', text: 'Mateo define su estilo, su nivel de autonomía y responde la entrevista de memoria: anécdotas, arrepentimientos y criterio.' },
  { to: 'demo/mapa', target: '#tour-graph', title: 'Mapa de talento y memoria', text: 'Cada fuente alimenta a los Clones. Filtra por Bus Factor para ver los silos críticos y consulta a un Clon sin interrumpir a la persona.' },
  { to: 'demo/agente', target: '#tour-cases', title: 'Agente gestor en acción', text: 'Tres casos diarios: escudo anti-interrupciones, delegación por habilidades blandas y reporte ejecutivo con riesgo al instante.' },
  { to: 'demo/gobernanza', target: '#tour-matrix', title: 'Gobernanza', text: 'Cada área ve solo lo que debe. Credenciales y salarios nunca salen de su dueño.' },
  { to: 'inicio', target: '#tour-mybrain', title: 'Ahora, con datos reales', text: 'Tu propio Clon: pregúntale, prepara mensajes para directivos, vigila tus indicadores, sigue tendencias y crece con un plan.' },
  { to: 'marca', target: '#tour-brand', title: 'Hifa: la marca', text: 'Guía de estilos con logo en 4 variantes, paleta con contraste WCAG verificado, tipografía e interacción.' },
]

const ring = ['ring-2', 'ring-emerald-400', 'ring-offset-4', 'ring-offset-ink']

function NavItem({ item, active, go }) {
  const { id, label, icon: Icon } = item
  return (
    <a href={`#/${id}`} onClick={(e) => { e.preventDefault(); go(id) }} aria-current={active ? 'page' : undefined}
      className={`relative flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm transition lg:min-h-8 ${active ? 'bg-zinc-800/70 font-medium text-zinc-50' : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'}`}>
      {active && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-emerald-400" aria-hidden />}
      <Icon className={`size-4.5 ${active ? 'text-emerald-400' : ''}`} aria-hidden />{label}
    </a>
  )
}

function HackathonCard({ compact }) {
  if (compact) return (
    <p className="flex items-center justify-center gap-2 border-b border-zinc-800 bg-gradient-to-r from-emerald-500/10 via-violet-500/10 to-emerald-500/10 px-4 py-1.5 text-center text-xs text-zinc-300">
      <img src="/brand/30x-logo.svg" alt="30X" className="h-4 shrink-0" /><span><b className="text-zinc-100">{BRAND.event}</b> · Reto Mycelium · prototipo no oficial</span>
    </p>
  )
  return (
    <div className="rounded-xl border border-amber-300/20 bg-amber-300/[0.04] px-3 py-2.5 text-xs leading-snug text-zinc-300">
      <p className="flex items-center gap-2 font-semibold text-amber-200"><img src="/brand/30x-logo.svg" alt="30X" className="h-5" />{BRAND.event}</p>
      <p className="mt-0.5">Reto Mycelium · prototipo no oficial</p>
      <p className="mt-1 text-zinc-400">{BRAND.author}</p>
    </div>
  )
}

function DataMenu({ b }) {
  if (!b.brain.profile) return null
  return (
    <details className="group rounded-lg border border-zinc-800 text-sm">
      <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 px-3 text-zinc-300 hover:text-zinc-50"><Database className="size-4" />Mis datos<ChevronDown className="ml-auto size-4 transition group-open:rotate-180" /></summary>
      <div className="space-y-0.5 border-t border-zinc-800 p-1.5">
        <button onClick={b.exportFile} className="flex min-h-9 w-full items-center gap-2 rounded-md px-2 text-zinc-300 hover:bg-zinc-800"><Download className="size-4" />Exportar mi cerebro</button>
        <label className="flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-zinc-300 hover:bg-zinc-800"><Upload className="size-4" />Importar un cerebro<input type="file" accept="application/json,.json" className="sr-only" onChange={b.importFile} /></label>
        <button onClick={b.reset} className="flex min-h-9 w-full items-center gap-2 rounded-md px-2 text-rose-300 hover:bg-rose-500/10"><Trash2 className="size-4" />Borrar mi cerebro</button>
      </div>
    </details>
  )
}

function DemoBar({ model, setModel, startTour }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="mb-8 flex flex-wrap items-center gap-2 border-b border-zinc-800 pb-4">
      <p className="mr-auto text-sm text-zinc-400"><span className="font-medium text-violet-300">Demo</span> con datos de ejemplo<span className="hidden sm:inline"> (equipo de Mateo)</span>. <a href="#/inicio" className="text-emerald-400 underline-offset-2 hover:underline">Ir a mi Clon</a></p>
      <div id="tour-model" className="relative rounded-lg">
        <button onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open}
          className="flex min-h-10 items-center gap-2 rounded-lg border border-zinc-800 bg-panel px-3 text-sm hover:border-zinc-700">
          <Cpu className="size-4 text-violet-400" aria-hidden />
          <span className="size-2 rounded-full" style={{ background: model.color }} />
          <span className="whitespace-nowrap font-medium">{model.name}</span>
          <ChevronDown className="size-4 text-zinc-400" aria-hidden />
        </button>
        {open && (
          <ul role="listbox" className="rise absolute right-0 z-30 mt-2 w-64 overflow-hidden rounded-lg border border-zinc-800 bg-panel shadow-2xl">
            {MODELS.map((m) => (
              <li key={m.id}>
                <button role="option" aria-selected={m.id === model.id} onClick={() => { setModel(m); setOpen(false) }}
                  className={`flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-zinc-800 ${m.id === model.id ? 'bg-zinc-800/60' : ''}`}>
                  <span className="size-2 rounded-full" style={{ background: m.color }} /><span className="flex-1">{m.name}</span><span className="text-xs text-zinc-400">{m.vendor}</span>
                </button>
              </li>
            ))}
            <li className="border-t border-zinc-800 px-3 py-2 text-xs text-zinc-400">La memoria no depende del proveedor.</li>
          </ul>
        )}
      </div>
      <button onClick={startTour} className="flex min-h-10 items-center gap-2 rounded-lg border border-violet-500/40 px-3 text-sm text-violet-200 hover:bg-violet-500/10"><PlayCircle className="size-4" />Tour</button>
    </div>
  )
}

export default function App() {
  const b = useBrain()
  const account = useAccount(b.brain, b.setBrain)
  const [route, go] = useRoute('inicio')
  const [model, setModel] = useState(MODELS[0])
  const [tour, setTour] = useState(-1)
  const [more, setMore] = useState(false)

  useEffect(() => { setMore(false) }, [route])
  useEffect(() => {
    if (tour < 0) return
    const s = TOUR[tour]
    go(s.to)
    const t = setTimeout(() => {
      const el = document.querySelector(s.target)
      el?.classList.add(...ring)
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 200)
    return () => { clearTimeout(t); document.querySelector(s.target)?.classList.remove(...ring) }
  }, [tour]) // eslint-disable-line react-hooks/exhaustive-deps

  const mine = MINE.find((m) => m.id === route)
  const isDemo = route.startsWith('demo/')
  const demoViews = {
    'demo/onboarding': <Onboarding model={model} />, 'demo/mapa': <TalentMap model={model} />,
    'demo/agente': <Agent model={model} />, 'demo/gobernanza': <Governance />,
  }

  let view
  if (route === 'marca') view = <BrandGuide />
  else if (isDemo && demoViews[route]) view = <><DemoBar model={model} setModel={setModel} startTour={() => setTour(0)} />{demoViews[route]}</>
  // Sin Supabase (modo local) se crea el Clon sin cuenta; con Supabase, primero cuenta o demo.
  else if (!b.brain.profile && account.configured !== false && !account.session) view = <div id="tour-mybrain"><Welcome account={account} go={go} onExample={b.setBrain} /></div>
  else if (!b.brain.profile) view = <div id="tour-mybrain"><Setup onDone={b.setBrain} onImport={b.importFile} /></div>
  else {
    const page = mine || MINE[0]
    view = (
      <>
        {page.title && (
          <header className="mb-8">
            <h1 className="text-3xl font-semibold tracking-tight">{page.title}</h1>
            <p className="mt-2 text-zinc-400">{page.sub}</p>
          </header>
        )}
        <page.C brain={b.brain} update={b.update} go={go} />
      </>
    )
  }

  const sidebar = (sheet) => (
    <>
      {!sheet && <a href="#/inicio" onClick={(e) => { e.preventDefault(); go('inicio') }} className="block rounded-lg px-1"><Logo size={30} /></a>}
      {!sheet && <HackathonCard />}
      <div className={sheet ? 'space-y-6' : '-mx-1 min-h-0 flex-1 space-y-4 overflow-y-auto px-1 [scrollbar-color:#27272a_transparent] [scrollbar-width:thin]'}>
      <nav aria-label="Mi Clon" className="space-y-0.5">
        <p className="px-3 pb-1.5 text-xs font-semibold text-zinc-300">{b.brain.profile ? `Clon de ${b.brain.profile.name.split(' ')[0]}` : 'Mi Clon'}</p>
        {MINE.filter((m) => !sheet || !BOTTOM.includes(m.id)).map((m) => <NavItem key={m.id} item={m} active={route === m.id} go={go} />)}
      </nav>
      <nav aria-label="Demo del reto" className="space-y-0.5">
        <p className="px-3 pb-1.5 text-xs font-semibold text-zinc-300">Demo del reto</p>
        {DEMO.map((m) => <NavItem key={m.id} item={m} active={route === m.id} go={go} />)}
        <NavItem item={{ id: 'marca', label: 'Marca', icon: Palette }} active={route === 'marca'} go={go} />
        <button onClick={() => setTour(0)} className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm text-violet-300 hover:bg-violet-500/10 lg:min-h-8"><PlayCircle className="size-4.5" />Tour para jueces</button>
      </nav>
      </div>
      <div className="space-y-2 border-t border-zinc-800/80 pt-4">
        <AccountPanel account={account} />
        <AISettings up />
        <DataMenu b={b} />
      </div>
    </>
  )

  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden border-r border-zinc-800/80 bg-panel/50 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:gap-4 lg:p-4">{sidebar(false)}</aside>

      <div className="min-w-0 flex-1">
        <div className="lg:hidden">
          <HackathonCard compact />
          <header className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
            <a href="#/inicio" onClick={(e) => { e.preventDefault(); go('inicio') }}><Logo size={28} sub={false} /></a>
            <AccountPanel account={account} compact />
          </header>
        </div>

        {b.error && <p role="alert" className="mx-5 mt-5 rounded-lg border border-rose-500/30 bg-rose-500/5 p-3 text-sm text-rose-200 lg:mx-10">{b.error}</p>}
        <main key={route} className="rise mx-auto max-w-6xl px-5 py-8 pb-28 lg:px-10 lg:py-12">{view}</main>
        <footer className="mx-auto max-w-6xl px-5 pb-28 text-xs leading-relaxed text-zinc-400 lg:px-10 lg:pb-8">
          <p><b className="text-zinc-300">{BRAND.name}</b>, {BRAND.tagline.toLowerCase()}. {BRAND.author}. {BRAND.disclaimer}</p>
        </footer>
      </div>

      <nav aria-label="Navegación principal" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-zinc-800 bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {BOTTOM.map((id) => {
          const { label, icon: Icon } = MINE.find((m) => m.id === id)
          return (
            <a key={id} href={`#/${id}`} onClick={(e) => { e.preventDefault(); go(id) }} aria-current={route === id ? 'page' : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs ${route === id ? 'text-emerald-400' : 'text-zinc-400'}`}>
              <Icon className="size-5" aria-hidden />{label}
            </a>
          )
        })}
        <button onClick={() => setMore(true)} aria-expanded={more} className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs ${more || !BOTTOM.includes(route) ? 'text-emerald-400' : 'text-zinc-400'}`}>
          <Ellipsis className="size-5" aria-hidden />Más
        </button>
      </nav>

      {more && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Más secciones">
          <button className="absolute inset-0 bg-black/60" aria-label="Cerrar" onClick={() => setMore(false)} />
          <div className="rise absolute inset-x-0 bottom-0 max-h-[85vh] space-y-6 overflow-y-auto rounded-t-2xl border-t border-zinc-800 bg-panel p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between"><p className="font-semibold">Más</p><button onClick={() => setMore(false)} aria-label="Cerrar" className="flex size-11 items-center justify-center rounded-lg text-zinc-300 hover:bg-zinc-800"><X className="size-5" /></button></div>
            <div className="space-y-6">{sidebar(true)}</div>
          </div>
        </div>
      )}

      {tour >= 0 && (
        <div role="dialog" aria-label="Tour para jueces" className="rise fixed inset-x-3 bottom-20 z-50 mx-auto max-w-lg rounded-xl border border-violet-500/40 bg-panel/95 p-4 shadow-2xl backdrop-blur lg:bottom-6 lg:left-64">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-xs font-medium text-violet-300">Tour para jueces, paso {tour + 1} de {TOUR.length}</span>
            <button onClick={() => setTour(-1)} aria-label="Cerrar tour" className="rounded-md p-1 text-zinc-400 hover:text-zinc-200"><X className="size-4" /></button>
          </div>
          <p className="font-semibold">{TOUR[tour].title}</p>
          <p className="mt-1 text-sm text-zinc-400">{TOUR[tour].text}</p>
          <div className="mt-3 flex gap-1.5">{TOUR.map((_, i) => <span key={i} className={`h-1 flex-1 rounded-full ${i <= tour ? 'bg-violet-400' : 'bg-zinc-800'}`} />)}</div>
          <div className="mt-3 flex justify-between">
            <button disabled={tour === 0} onClick={() => setTour(tour - 1)} className="flex min-h-9 items-center gap-1 text-sm text-zinc-400 hover:text-zinc-100 disabled:opacity-30"><ArrowLeft className="size-4" />Anterior</button>
            {tour < TOUR.length - 1
              ? <button onClick={() => setTour(tour + 1)} className="flex min-h-9 items-center gap-1 text-sm font-medium text-emerald-400 hover:text-emerald-300">Siguiente<ArrowRight className="size-4" /></button>
              : <button onClick={() => setTour(-1)} className="min-h-9 text-sm font-medium text-emerald-400">Terminar</button>}
          </div>
        </div>
      )}
    </div>
  )
}
