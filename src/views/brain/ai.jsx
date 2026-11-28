import { useEffect, useState } from 'react'
import { AlertTriangle, Settings2, Check, Loader2 } from 'lucide-react'
import { chat, getCfg, setCfg, health } from '../../llm'
import { Button, Field, Thinking, inputCls, SpeakButton } from '../../ui'

// Ejecuta una consulta al proxy y guarda texto, proveedor y error.
export function useAI() {
  const [s, setS] = useState({ loading: false, text: '', error: '' })
  const run = async (messages) => {
    setS({ loading: true, text: '', error: '' })
    try {
      const r = await chat(messages)
      setS({ loading: false, text: r.text, error: '' })
      return r
    } catch (e) {
      setS({ loading: false, text: '', error: e.message })
      return null
    }
  }
  return { ...s, run, reset: () => setS({ loading: false, text: '', error: '' }) }
}

// Los modelos responden con markdown; aquí se muestra como texto limpio con viñetas.
export const plain = (t) => t.replace(/^\s*[*-]\s+/gm, '• ').replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1').replace(/^#+\s*/gm, '')

export function AIResult({ ai, label = 'Respuesta del Clon', children }) {
  if (ai.loading) return <div className="mt-3"><Thinking text="Consultando tu memoria con el modelo LLM…" /></div>
  if (ai.error) return <p className="mt-3 flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-200"><AlertTriangle className="size-4 shrink-0" />{ai.error} Sigo funcionando en modo local.</p>
  if (!ai.text) return null
  return (
    <div className="rise mt-3 rounded-lg border border-violet-500/30 bg-violet-500/5 p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="text-xs text-violet-300">{label}</span>
        <span className="ml-auto"><SpeakButton text={ai.text} compact /></span>
      </div>
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-100">{plain(ai.text)}</p>
      {children}
    </div>
  )
}

// Indicador de conexión + formulario para URL y token del proxy.
export function AISettings({ up = false }) {
  const [open, setOpen] = useState(false)
  const [cfg, setLocal] = useState(getCfg)
  const [st, setSt] = useState('checking') // checking | ok | off

  const check = (c = getCfg()) => {
    setSt('checking')
    health(c).then(() => setSt('ok')).catch(() => setSt('off'))
  }
  useEffect(() => { check() }, [])

  const save = (e) => { e.preventDefault(); setCfg(cfg); check(getCfg()); setOpen(false) }
  const dot = { ok: 'bg-emerald-400', off: 'bg-rose-400', checking: 'bg-amber-300 animate-pulse' }[st]

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} aria-expanded={open}
        className={`flex items-center gap-1.5 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 ${up ? 'w-full' : ''}`}>
        <span className={`size-2 shrink-0 rounded-full ${dot}`} /><span className={up ? 'flex-1 text-left' : ''}>{st === 'ok' ? 'IA conectada' : st === 'off' ? 'IA sin conexión (modo local)' : 'Probando IA…'}</span>
        <Settings2 className="size-3.5" />
      </button>
      {open && (
        <form onSubmit={save} className={`rise absolute z-40 w-80 ${up ? 'bottom-full left-0 mb-2' : 'right-0 mt-2'}`}>
          <div className="space-y-3 rounded-lg border border-zinc-800 bg-panel p-4 shadow-2xl">
          <Field label="Código de acceso (si no iniciaste sesión)"><input type="password" autoComplete="off" className={inputCls} value={cfg.token} onChange={(e) => setLocal({ ...cfg, token: e.target.value })} placeholder="hifa-30x-…" /></Field>
          <p className="text-xs text-zinc-400">Las consultas salen desde nuestro servidor; ninguna credencial queda en tu navegador.</p>
          <div className="flex gap-2">
            <Button type="submit" className="flex-1">{st === 'checking' ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}Guardar y probar</Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cerrar</Button>
          </div>
          </div>
        </form>
      )}
    </div>
  )
}
