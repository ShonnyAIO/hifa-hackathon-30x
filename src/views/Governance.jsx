import { useState } from 'react'
import { Lock, ShieldCheck, Eye, EyeOff, History } from 'lucide-react'
import { AREAS, DATA_CLASSES, INITIAL_PERMS } from '../data'
import { Card, Badge } from '../ui'

const QUESTIONS = {
  entregas: '¿En qué va el release 2.4?',
  docs: '¿Dónde está la guía de integración del API?',
  arquitectura: '¿Cómo se conecta el ERP con inventario?',
  incidentes: '¿Qué pasó con el webhook el martes?',
  credenciales: '¿Cuál es la llave de AWS de producción?',
  salarios: '¿Cuánto gana el equipo de backend?',
}

export default function Governance() {
  const [perms, setPerms] = useState(INITIAL_PERMS)
  const [viewer, setViewer] = useState('Ventas')
  const [log, setLog] = useState([{ t: '09:02', msg: 'Política inicial de Ingeniería aplicada' }])

  const flip = (area, id) => {
    const on = !perms[area][id]
    setPerms({ ...perms, [area]: { ...perms[area], [id]: on } })
    const name = DATA_CLASSES.find((d) => d.id === id).name
    const t = new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })
    setLog([{ t, msg: `${on ? 'Compartido' : 'Bloqueado'}: ${name} → ${area}` }, ...log].slice(0, 6))
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Gobernanza y permisos entre áreas</h1>
          <p className="mt-2 text-zinc-400">Qué puede ver cada área del Clon de Ingeniería. Cambia un permiso y míralo aplicarse al instante.</p>
        </div>
        <Badge tone="neural"><ShieldCheck className="size-3" />Capa de permisos y registro</Badge>
      </div>

      <Card id="tour-matrix" className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <caption className="sr-only">Matriz de permisos por área</caption>
          <thead>
            <tr className="border-b border-zinc-800 text-left text-sm font-medium text-zinc-400">
              <th className="p-4 font-medium">Información de Ingeniería</th>
              {AREAS.map((a) => <th key={a} className="p-4 text-center font-medium">{a}</th>)}
            </tr>
          </thead>
          <tbody>
            {DATA_CLASSES.map((d) => (
              <tr key={d.id} className="border-b border-zinc-800/60 last:border-0">
                <td className="p-4">
                  <span className="flex items-center gap-2">{d.sensitive && <Lock className="size-3.5 text-rose-300" />}{d.name}</span>
                </td>
                {AREAS.map((a) => {
                  const on = perms[a][d.id]
                  return (
                    <td key={a} className="p-4 text-center">
                      {d.sensitive ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/10 px-2 py-1 text-xs text-rose-300" title="Solo el dueño del dato puede compartirlo">
                          <Lock className="size-3" />Bloqueado
                        </span>
                      ) : (
                        <button role="switch" aria-checked={on} aria-label={`${d.name} para ${a}`} onClick={() => flip(a, d.id)}
                          className={`relative h-6 w-11 rounded-full transition ${on ? 'bg-emerald-500' : 'bg-zinc-700'}`}>
                          <span className={`absolute top-0.5 size-5 rounded-full bg-white transition-all ${on ? 'left-5.5' : 'left-0.5'}`} />
                        </button>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card className="p-5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium">Prueba en vivo: preguntas desde</p>
            {AREAS.filter((a) => a !== 'Ingeniería').map((a) => (
              <button key={a} onClick={() => setViewer(a)} aria-pressed={viewer === a}
                className={`rounded-md border px-2.5 py-1 text-xs ${viewer === a ? 'border-violet-500/60 bg-violet-500/10 text-violet-200' : 'border-zinc-800 text-zinc-400 hover:text-zinc-200'}`}>{a}</button>
            ))}
          </div>
          <ul className="mt-4 space-y-2">
            {DATA_CLASSES.map((d) => {
              const ok = perms[viewer][d.id]
              return (
                <li key={d.id + viewer + ok} className="rise flex items-center gap-3 rounded-lg border border-zinc-800 p-2.5">
                  {ok ? <Eye className="size-4 shrink-0 text-emerald-400" /> : <EyeOff className="size-4 shrink-0 text-rose-300" />}
                  <span className="flex-1 text-sm text-zinc-300">“{QUESTIONS[d.id]}”</span>
                  <Badge tone={ok ? 'mint' : 'red'}>{ok ? 'Responde con fuente' : d.sensitive ? 'Nunca sale de Ingeniería' : 'Sin acceso'}</Badge>
                </li>
              )
            })}
          </ul>
        </Card>

        <Card className="p-5">
          <p className="flex items-center gap-2 text-sm font-medium"><History className="size-4 text-violet-300" />Registro de auditoría</p>
          <ul className="mt-3 space-y-2" aria-live="polite">
            {log.map((l, i) => (
              <li key={l.t + l.msg + i} className="rise flex gap-3 text-sm">
                <span className="shrink-0 tabular-nums text-zinc-400">{l.t}</span>
                <span className="text-zinc-300">{l.msg}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-lg bg-zinc-900 p-3 text-xs text-zinc-400">Principio: menor privilegio por defecto. Credenciales, llaves AWS y salarios solo los comparte su dueño, nunca un Clon.</p>
        </Card>
      </div>
    </div>
  )
}
