import { useEffect, useRef, useState } from 'react'
import { Loader2, Volume2, Square, Mic } from 'lucide-react'
import { splitText, toSpeech } from './tts-text'
import { headers } from './llm'

export const Card = ({ className = '', children, ...p }) => (
  <div className={`rounded-xl border border-zinc-800 bg-panel ${className}`} {...p}>{children}</div>
)

const tones = {
  mint: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  neural: 'bg-violet-500/10 text-violet-300 border-violet-500/30',
  amber: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  red: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
  zinc: 'bg-zinc-800/60 text-zinc-300 border-zinc-700',
}
export const Badge = ({ tone = 'zinc', children, className = '' }) => (
  <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${tones[tone]} ${className}`}>{children}</span>
)

export const Button = ({ variant = 'primary', className = '', children, ...p }) => {
  const v = {
    primary: 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400',
    ghost: 'border border-zinc-700 text-zinc-200 hover:bg-zinc-800',
    neural: 'bg-violet-600 text-white hover:bg-violet-500',
  }[variant]
  return (
    <button className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-emerald-400 ${v} ${className}`} {...p}>
      {children}
    </button>
  )
}

export const Thinking = ({ text }) => (
  <div className="flex items-center gap-2 text-sm text-zinc-400">
    <Loader2 className="size-4 animate-spin text-emerald-400" aria-hidden /> {text}
  </div>
)

// Avanza 0..n con un retardo fijo entre pasos; -1 = sin iniciar.
export function useSequence(n, ms = 900) {
  const [i, setI] = useState(-1)
  useEffect(() => {
    if (i < 0 || i >= n) return
    const t = setTimeout(() => setI(i + 1), ms)
    return () => clearTimeout(t)
  }, [i, n, ms])
  return { step: i, start: () => setI(0), reset: () => setI(-1), done: i >= n }
}

// Efecto máquina de escribir para los entregables generados.
export function useTypewriter(text, active, speed = 8) {
  const [len, setLen] = useState(0)
  useEffect(() => {
    if (!active) return setLen(0)
    if (len >= text.length) return
    const t = setTimeout(() => setLen((l) => Math.min(text.length, l + 3)), speed)
    return () => clearTimeout(t)
  }, [active, len, text, speed])
  return text.slice(0, len)
}

export const Progress = ({ value, color = '#10b981' }) => (
  <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${value}%`, background: color }} />
  </div>
)

export const loadColor = (l) => (l >= 75 ? '#f43f5e' : l >= 55 ? '#f59e0b' : '#10b981')

// Voz del Clon: el navegador pide audio a /api/tts (nuestro backend, que llama a Sol con SOL_API_KEY).
let stopCurrent = () => {}

async function fetchTTS(text, signal) {
  const r = await fetch('/api/tts', { method: 'POST', headers: headers(), body: JSON.stringify({ text }), signal })
  if (!r.ok) {
    const j = await r.json().catch(() => null)
    throw Object.assign(new Error(j?.error?.message || `El servidor de voz respondió ${r.status}.`), { code: j?.error?.code })
  }
  if (!r.headers.get('content-type')?.startsWith('audio/')) throw new Error('El servidor de voz no devolvió audio.')
  return r
}

const canStream = typeof window !== 'undefined' && window.MediaSource?.isTypeSupported?.('audio/mpeg')

// Reproduce mientras llega el audio: suena con el primer bloque (≈1–2 s) en vez de esperar el MP3 completo.
async function playStreamed(chunks, signal, holder, onStart) {
  const ms = new MediaSource()
  const audio = (holder.audio = new window.Audio())
  audio.src = URL.createObjectURL(ms)
  await new Promise((r) => ms.addEventListener('sourceopen', r, { once: true }))
  const sb = ms.addSourceBuffer('audio/mpeg')
  sb.mode = 'sequence' // los trozos se encadenan sin huecos de tiempo
  const append = (buf) => new Promise((res, rej) => {
    sb.addEventListener('updateend', res, { once: true })
    sb.addEventListener('error', () => rej(new Error('No se pudo reproducir el audio.')), { once: true })
    sb.appendBuffer(buf)
  })
  const ended = new Promise((res, rej) => {
    audio.onended = res
    audio.onpause = () => { if (signal.aborted) res() }
    audio.onerror = () => rej(new Error('No se pudo reproducir el audio.'))
  })
  let started = false
  for (const chunk of chunks) {
    const reader = (await fetchTTS(chunk, signal)).body.getReader()
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      await append(value)
      if (!started) { started = true; onStart(); audio.play().catch(() => {}) }
    }
  }
  if (ms.readyState === 'open') ms.endOfStream()
  await ended
  URL.revokeObjectURL(audio.src)
}

// Respaldo sin streaming: primer trozo corto para que empiece antes.
async function playBuffered(chunks, signal, holder, onStart) {
  for (const chunk of chunks) {
    const url = URL.createObjectURL(await (await fetchTTS(chunk, signal)).blob())
    const audio = (holder.audio = new window.Audio(url))
    onStart()
    await new Promise((resolve, reject) => {
      audio.onended = resolve
      audio.onpause = resolve
      audio.onerror = () => reject(new Error('No se pudo reproducir el audio.'))
      audio.play().catch(reject)
    })
    URL.revokeObjectURL(url)
    if (signal.aborted) return
  }
}

// Divide el texto: la primera frase sola (sale rápido) y el resto en bloques normales.
function speechChunks(text) {
  const all = splitText(toSpeech(text))
  if (!all.length || canStream) return all
  const [first, ...rest] = splitText(all[0], 200)
  return [first, ...splitText([...rest, ...all.slice(1)].join(' '))].filter(Boolean)
}

// Respaldo solo si falta la clave y el navegador sí trae voces (en Linux suele no traerlas).
function browserVoice(text) {
  const s = window.speechSynthesis
  const voices = s?.getVoices() || []
  if (!voices.length) return false
  s.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'es-ES'
  u.voice = voices.find((v) => v.lang.startsWith('es')) || null
  s.speak(u)
  return true
}

export const stopVoice = () => stopCurrent()

export function SpeakButton({ text, label = 'Escuchar', compact = false, disabled = false, autoPlay = false }) {
  const [st, setSt] = useState('idle') // idle | loading | playing | error
  const [err, setErr] = useState('')
  const ctl = useRef(null)
  useEffect(() => () => ctl.current?.stop(), [])

  const play = async () => {
    if (st === 'loading' || st === 'playing') return ctl.current?.stop() // segundo clic = detener (evita doble envío)
    stopCurrent()
    const chunks = speechChunks(text)
    if (!chunks.length) return
    const ac = new AbortController()
    const holder = { audio: null }
    let stopped = false
    const handle = { stop() { stopped = true; ac.abort(); holder.audio?.pause(); setSt('idle') } }
    ctl.current = handle
    stopCurrent = () => handle.stop()
    setSt('loading'); setErr('')
    try {
      await (canStream ? playStreamed : playBuffered)(chunks, ac.signal, holder, () => setSt('playing'))
      if (stopped) return
      setSt('idle')
    } catch (e) {
      if (stopped || e.name === 'AbortError') return
      if (e.code === 'missing_key' && browserVoice(chunks.join(' '))) return setSt('idle')
      setSt('error'); setErr(e.message)
    }
  }

  // Solo al montar: en Conversar el Clon habla apenas llega su respuesta.
  useEffect(() => { if (autoPlay) play() }, [])

  const icon = st === 'loading' ? <Loader2 className={compact ? 'size-3.5 animate-spin' : 'size-4 animate-spin'} />
    : st === 'playing' ? <Square className={compact ? 'size-3.5' : 'size-4'} />
    : <Volume2 className={compact ? 'size-3.5' : 'size-4'} />
  const text_ = st === 'loading' ? 'Generando voz…' : st === 'playing' ? 'Detener' : label
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {compact
        ? <button type="button" onClick={play} disabled={disabled} aria-live="polite" className="inline-flex items-center gap-1 text-xs text-violet-300 hover:text-violet-200 disabled:opacity-40">{icon}{text_}</button>
        : <Button type="button" variant="ghost" onClick={play} disabled={disabled} aria-live="polite">{icon}{text_}</Button>}
      {st === 'error' && <span role="alert" className="text-xs text-amber-200">{err}</span>}
    </span>
  )
}

// Nota de voz → texto con Sol (POST /api/stt). Un toque empieza a grabar y otro envía; se corta sola a los 3 minutos.
// El audio no se guarda: solo viaja al servidor para transcribirse.
const MAX_NOTE_MS = 180_000
const SILENT_PEAK = 0.02 // por debajo de este nivel la nota no trae voz: no se envía a Sol (se cobra igual)

export async function transcribe(blob) {
  const type = (blob.type || 'audio/webm').split(';')[0]
  const r = await fetch('/api/stt', {
    method: 'POST', body: blob,
    headers: { ...headers(), 'Content-Type': type, 'Idempotency-Key': `nota-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}` },
    signal: AbortSignal.timeout(70_000),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error?.message || `El servidor de voz respondió ${r.status}.`)
  return d.text || ''
}

export function MicButton({ onText, label = 'Responder con nota de voz', disabled = false, big = false }) {
  const [st, setSt] = useState('idle') // idle | recording | sending | error
  const [err, setErr] = useState('')
  const [level, setLevel] = useState(0) // 0–1, volumen del micrófono mientras se graba
  const [quiet, setQuiet] = useState(false) // lleva 3 s grabando sin oír voz
  const rec = useRef(null)
  useEffect(() => () => rec.current?.cancel(), [])

  const start = async () => {
    setErr('')
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { setSt('error'); return setErr('Este navegador no permite grabar audio.') }
    let stream
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch {
      setSt('error'); return setErr('Permite el micrófono en tu navegador para grabar.')
    }
    stopVoice() // si el Clon estaba hablando, se calla
    const mr = new MediaRecorder(stream)
    const parts = []
    let cancelled = false
    const timer = setTimeout(() => mr.state === 'recording' && mr.stop(), MAX_NOTE_MS)
    // Medidor de nivel: muestra si el micrófono capta voz y evita enviar notas en silencio.
    const ac = new AudioContext()
    const an = ac.createAnalyser()
    an.fftSize = 512
    ac.createMediaStreamSource(stream).connect(an)
    const samples = new Float32Array(an.fftSize)
    let peak = 0
    const t0 = Date.now()
    const meter = setInterval(() => {
      an.getFloatTimeDomainData(samples)
      const rms = Math.sqrt(samples.reduce((a, v) => a + v * v, 0) / samples.length)
      peak = Math.max(peak, rms)
      setLevel(Math.min(1, rms * 8))
      setQuiet(Date.now() - t0 > 3000 && peak < SILENT_PEAK)
    }, 100)
    mr.ondataavailable = (e) => e.data.size && parts.push(e.data)
    mr.onstop = async () => {
      clearTimeout(timer)
      clearInterval(meter)
      ac.close()
      setLevel(0); setQuiet(false)
      stream.getTracks().forEach((t) => t.stop())
      if (cancelled) return
      if (peak < SILENT_PEAK) { setSt('error'); return setErr('No se escuchó tu voz. Revisa en Chrome (ícono del candado) qué micrófono está activo y habla cerca de él.') }
      setSt('sending')
      try {
        const text = await transcribe(new Blob(parts, { type: mr.mimeType }))
        setSt('idle')
        if (text) onText(text); else { setSt('error'); setErr('No se entendió la nota; intenta de nuevo más cerca del micrófono.') }
      } catch (e) { setSt('error'); setErr(e.message) }
    }
    rec.current = { stop: () => mr.state === 'recording' && mr.stop(), cancel: () => { cancelled = true; if (mr.state === 'recording') mr.stop() } }
    mr.start()
    setSt('recording')
  }
  const toggle = () => (st === 'recording' ? rec.current?.stop() : st !== 'sending' && start())

  const size = big ? 'size-6' : 'size-4'
  const text_ = st === 'recording' ? 'Enviar nota' : st === 'sending' ? 'Transcribiendo…' : label
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" onClick={toggle} disabled={disabled || st === 'sending'} aria-pressed={st === 'recording'}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full font-medium transition disabled:opacity-40 ${big ? 'px-6 py-3 text-base' : 'px-4 py-2 text-sm'} ${st === 'recording' ? 'bg-rose-500 text-white hover:bg-rose-400' : 'bg-violet-600 text-white hover:bg-violet-500'}`}>
        {st === 'sending' ? <Loader2 className={`${size} animate-spin`} /> : st === 'recording' ? <Square className={size} /> : <Mic className={size} />}
        {text_}
        {st === 'recording' && <span className="h-3 w-10 overflow-hidden rounded-full bg-white/30" aria-hidden><span className="block h-full rounded-full bg-white transition-[width] duration-100" style={{ width: `${Math.max(8, level * 100)}%` }} /></span>}
      </button>
      {st === 'recording' && quiet && <span role="status" className="text-xs text-amber-200">No te escucho: revisa que el micrófono correcto esté activo.</span>}
      {st === 'error' && <span role="alert" className="text-xs text-amber-200">{err}</span>}
    </span>
  )
}

// Radar de habilidades: items = [[etiqueta, valor 0-100, esBlanda]].
export function Radar({ items, label }) {
  const c = 110, r = 80
  const pt = (i, v) => {
    const a = (Math.PI * 2 * i) / items.length - Math.PI / 2
    return [c + Math.cos(a) * r * v, c + Math.sin(a) * r * v]
  }
  return (
    <svg viewBox="-30 0 280 220" className="w-full max-w-[300px]" role="img" aria-label={label}>
      {[0.25, 0.5, 0.75, 1].map((s) => (
        <polygon key={s} points={items.map((_, i) => pt(i, s).join(',')).join(' ')} fill="none" stroke="#27272a" />
      ))}
      {items.map((_, i) => <line key={i} x1={c} y1={c} x2={pt(i, 1)[0]} y2={pt(i, 1)[1]} stroke="#27272a" />)}
      <polygon points={items.map(([, v], i) => pt(i, v / 100).join(',')).join(' ')} fill="rgba(16,185,129,.18)" stroke="#10b981" strokeWidth="1.5" />
      {items.map(([l, , soft], i) => {
        const [x, y] = pt(i, 1.22)
        return <text key={l + i} x={x} y={y} fontSize="8.5" fill={soft ? '#c4b5fd' : '#a1a1aa'} textAnchor="middle" dominantBaseline="middle">{l}</text>
      })}
    </svg>
  )
}

export const Field = ({ label, children }) => (
  <label className="block space-y-1.5">
    <span className="text-sm font-medium text-zinc-400">{label}</span>
    {children}
  </label>
)
export const inputCls = 'w-full rounded-lg border border-zinc-800 bg-ink px-3 py-2 text-sm placeholder:text-zinc-500 focus:border-emerald-500/60 focus:outline-none'
