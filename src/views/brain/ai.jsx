import { useEffect, useState } from 'react'
import { Cpu, AlertTriangle, Settings2, Check, Loader2 } from 'lucide-react'
import { chat, getCfg, setCfg, health } from '../../llm'
import { Badge, Button, Field, Thinking, inputCls, SpeakButton } from '../../ui'

// Ejecuta una consulta al proxy y guarda texto, proveedor y error.
export function useAI() {
  const [s, setS] = useState({ loading: false, text: '', provider: '', error: '' })
  const run = async (messages) => {
    setS({ loading: true, text: '', provider: '', error: '' })
    try {
      const r = await chat(messages)
      setS({ loading: false, text: r.text, provider: r.provider, error: '' })
      return r
    } catch (e) {
      setS({ loading: false, text: '', provider: '', error: e.message })
      return null
    }
  }
  return { ...s, run, reset: () => setS({ loading: false, text: '', provider: '', error: '' }) }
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
        <Badge tone="neural"><Cpu className="size-3" />{ai.provider} vía ShonnyProxy</Badge>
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
  const [st, setSt] = useState({ state: 'checking', providers: [] })

  const check = (c = getCfg()) => {
    setSt({ state: 'checking', providers: [] })
    health(c).then((h) => setSt({ state: 'ok', providers: h.active_providers || [] })).catch(() => setSt({ state: 'off', providers: [] }))
  }
  useEffect(() => { check() }, [])

  const save = (e) => { e.preventDefault(); setCfg(cfg); check(getCfg()); setOpen(false) }
  const dot = { ok: 'bg-emerald-400', off: 'bg-rose-400', checking: 'bg-amber-300 animate-pulse' }[st.state]

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} aria-expanded={open}
        className={`flex items-center gap-1.5 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 ${up ? 'w-full' : ''}`}>
        <span className={`size-2 shrink-0 rounded-full ${dot}`} /><span className={up ? 'flex-1 text-left' : ''}>{up ? '' : 'Motor IA: '}{st.state === 'ok' ? `ShonnyProxy · ${st.providers.length} proveedores` : st.state === 'off' ? 'IA sin conexión (modo local)' : 'Probando IA…'}</span>
        <Settings2 className="size-3.5" />
      </button>
      {open && (
        <form onSubmit={save} className={`rise absolute z-40 w-80 ${up ? 'bottom-full left-0 mb-2' : 'right-0 mt-2'}`}>
          <div className="space-y-3 rounded-lg border border-zinc-800 bg-panel p-4 shadow-2xl">
          <Field label="URL de ShonnyProxy (vacío = servidor /api/llm)"><input className={inputCls} value={cfg.url} onChange={(e) => setLocal({ ...cfg, url: e.target.value })} placeholder="Vacío usa /api/llm en servidor" /></Field>
          <Field label="Código de acceso (si no iniciaste sesión)"><input type="password" autoComplete="off" className={inputCls} value={cfg.token} onChange={(e) => setLocal({ ...cfg, token: e.target.value })} placeholder="Bearer token" /></Field>
          {st.providers.length > 0 && <p className="text-xs text-zinc-400">Activos: {st.providers.join(', ')}</p>}
          <p className="text-xs text-zinc-400">Por defecto las consultas salen desde el servidor (/api/llm) sin exponer credenciales en el navegador.</p>
          <div className="flex gap-2">
            <Button type="submit" className="flex-1">{st.state === 'checking' ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}Guardar y probar</Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cerrar</Button>
          </div>
          </div>
        </form>
      )}
    </div>
  )
}
