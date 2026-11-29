import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Cloud, CloudOff, LogIn, LogOut, Loader2, Check, X, AlertTriangle } from 'lucide-react'
import { Button, Field, inputCls } from '../../ui'
import { EMPTY, validateBrain } from '../../brain'

const SESSION_KEY = 'hifa.session.v1'

function loadSession() {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY))
    return s?.access_token && s?.user?.email ? s : null
  } catch { return null }
}

// Hook de sesión + sincronización automática del cerebro con /api/brain (Supabase).
export function useAccount(brain, setBrain) {
  const [session, setSession] = useState(loadSession)
  const [configured, setConfigured] = useState(null) // null = consultando; false = sin Supabase (modo local)
  const [syncState, setSyncState] = useState('idle') // idle | loading | saving | synced | error
  const [syncError, setSyncError] = useState('')
  const skipNextSave = useRef(false)

  useEffect(() => {
    fetch('/api/auth').then((r) => r.json()).then((d) => setConfigured(Boolean(d.configured))).catch(() => setConfigured(false))
  }, [])

  const saveSession = (next) => {
    setSession(next)
    if (next) localStorage.setItem(SESSION_KEY, JSON.stringify(next))
    else localStorage.removeItem(SESSION_KEY)
  }

  const refreshIfNeeded = async (s) => {
    if (!s?.refresh_token) return null
    const r = await fetch('/api/auth', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'refresh', refresh_token: s.refresh_token }),
    })
    if (!r.ok) return null
    const d = await r.json()
    if (!d.access_token) return null
    const updated = { access_token: d.access_token, refresh_token: d.refresh_token || s.refresh_token, user: d.user?.email ? d.user : s.user }
    saveSession(updated)
    return updated
  }

  const authedFetch = async (url, opts = {}, activeSession = session) => {
    if (!activeSession?.access_token) return null
    const headers = { ...(opts.headers || {}), Authorization: `Bearer ${activeSession.access_token}` }
    let r = await fetch(url, { ...opts, headers })
    if (r.status === 401 && activeSession.refresh_token) {
      const renewed = await refreshIfNeeded(activeSession)
      if (renewed) r = await fetch(url, { ...opts, headers: { ...(opts.headers || {}), Authorization: `Bearer ${renewed.access_token}` } })
    }
    return r
  }

  // Al iniciar sesión: trae el cerebro de la nube; si la cuenta es nueva (nube vacía), arranca limpio en Setup.
  const pullOrPush = async (activeSession) => {
    setSyncState('loading')
    setSyncError('')
    try {
      const r = await authedFetch('/api/brain', { method: 'GET' }, activeSession)
      if (!r || !r.ok) {
        const d = await r?.json().catch(() => ({}))
        setSyncState('error')
        setSyncError(d?.error?.message || 'No se pudo sincronizar con la nube.')
        return
      }
      const d = await r.json()
      skipNextSave.current = true
      setBrain(d.brain?.profile ? validateBrain(d.brain) : EMPTY)
      setSyncState('synced')
    } catch {
      setSyncState('error')
      setSyncError('Sin conexión con la nube.')
    }
  }

  // Sincroniza al arrancar si ya hay sesión guardada.
  useEffect(() => {
    if (session?.access_token) pullOrPush(session)
  }, [session?.user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Guardado automático con debounce cada vez que cambia el cerebro estando autenticado.
  useEffect(() => {
    if (!session?.access_token) return
    if (skipNextSave.current) { skipNextSave.current = false; return }
    const t = setTimeout(async () => {
      setSyncState('saving')
      setSyncError('')
      try {
        const r = await authedFetch('/api/brain', {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ brain }),
        })
        if (r?.ok) setSyncState('synced')
        else { setSyncState('error'); setSyncError('No se pudo guardar en la nube.') }
      } catch {
        setSyncState('error')
        setSyncError('Sin conexión con la nube.')
      }
    }, 1200)
    return () => clearTimeout(t)
  }, [brain]) // eslint-disable-line react-hooks/exhaustive-deps

  const logout = () => {
    skipNextSave.current = true
    saveSession(null)
    setBrain(EMPTY)
    setSyncState('idle')
    setSyncError('')
  }

  // Borra el cerebro de la nube y de este navegador, y cierra la sesión.
  const deleteCloud = async () => {
    if (!confirm('Vas a borrar tu cerebro de la nube y de este navegador, y se cerrará tu sesión. No se puede deshacer: exporta antes si quieres conservarlo.')) return
    setSyncState('saving')
    setSyncError('')
    const r = await authedFetch('/api/brain', { method: 'DELETE' }).catch(() => null)
    if (!r?.ok) {
      setSyncState('error')
      return setSyncError('No se pudo borrar el cerebro de la nube. Intenta de nuevo.')
    }
    logout()
  }

  return { session, configured, syncState, syncError, saveSession, pullOrPush, logout, deleteCloud }
}

// Formulario de cuenta: lo usan el modal de la barra lateral y la pantalla de bienvenida.
export function AuthForm({ account, initialMode = 'signin', onDone = () => {} }) {
  const [mode, setMode] = useState(initialMode) // signin | signup
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    try {
      const r = await fetch('/api/auth', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: mode, email, password }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) { setError(d.error?.message || 'No se pudo iniciar sesión.'); setBusy(false); return }
      if (d.needsEmailConfirmation) {
        setNotice('Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.')
        setMode('signin')
        setBusy(false)
        return
      }
      account.saveSession({ access_token: d.access_token, refresh_token: d.refresh_token, user: d.user })
      onDone()
      setPassword('')
    } catch {
      setError('No hay conexión con el servidor de autenticación.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      {account.configured === false && (
        <p className="mt-4 flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-200">
          <AlertTriangle className="size-4 shrink-0" />Supabase Auth no está configurado en el servidor. Puedes seguir usando Hifa en modo local.
        </p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-1 rounded-lg bg-ink p-1 text-sm" role="tablist">
        <button type="button" role="tab" aria-selected={mode === 'signin'} onClick={() => { setMode('signin'); setError(''); setNotice('') }}
          className={`min-h-9 rounded-md font-medium transition ${mode === 'signin' ? 'bg-zinc-800 text-zinc-50' : 'text-zinc-400 hover:text-zinc-200'}`}>Iniciar sesión</button>
        <button type="button" role="tab" aria-selected={mode === 'signup'} onClick={() => { setMode('signup'); setError(''); setNotice('') }}
          className={`min-h-9 rounded-md font-medium transition ${mode === 'signup' ? 'bg-zinc-800 text-zinc-50' : 'text-zinc-400 hover:text-zinc-200'}`}>Crear cuenta</button>
      </div>

      <form onSubmit={submit} className="mt-4 space-y-4">
        <Field label="Correo electrónico">
          <input type="email" required autoComplete="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" autoFocus />
        </Field>
        <Field label="Contraseña (mínimo 6 caracteres)">
          <input type="password" required minLength={6} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••" />
        </Field>

        {error && <p role="alert" className="flex gap-2 rounded-lg border border-rose-500/30 bg-rose-500/5 p-2.5 text-xs text-rose-200"><AlertTriangle className="size-4 shrink-0" />{error}</p>}
        {notice && <p role="status" className="flex gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2.5 text-xs text-emerald-200"><Check className="size-4 shrink-0" />{notice}</p>}

        <Button type="submit" disabled={busy || !account.configured} className="w-full">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
          {mode === 'signin' ? 'Entrar y sincronizar' : 'Crear cuenta'}
        </Button>
      </form>
    </div>
  )
}

export function AccountPanel({ account, compact = false }) {
  const [open, setOpen] = useState(false)
  const syncLabel = {
    idle: 'Nube lista',
    loading: 'Cargando nube…',
    saving: 'Guardando…',
    synced: 'Sincronizado',
    error: 'Error de nube',
  }[account.syncState]

  if (account.session) {
    if (compact) {
      return (
        <button onClick={account.logout} title={`Cerrar sesión (${account.session.user.email})`}
          className="flex min-h-10 items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 text-xs text-emerald-300">
          <Cloud className="size-3.5" />{syncLabel}
        </button>
      )
    }
    return (
      <div className="rounded-lg border border-zinc-800 bg-ink/60 p-2.5 text-xs">
        <div className="flex items-center gap-2">
          {account.syncState === 'saving' || account.syncState === 'loading'
            ? <Loader2 className="size-3.5 shrink-0 animate-spin text-emerald-400" />
            : account.syncState === 'error'
              ? <CloudOff className="size-3.5 shrink-0 text-rose-300" />
              : <Cloud className="size-3.5 shrink-0 text-emerald-400" />}
          <span className="truncate font-medium text-zinc-200" title={account.session.user.email}>{account.session.user.email}</span>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className={account.syncState === 'error' ? 'text-rose-300' : 'text-zinc-400'}>{account.syncError || syncLabel}</span>
          <button onClick={account.logout} className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100">
            <LogOut className="size-3" />Salir
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      <button onClick={() => setOpen(true)}
        className={`flex min-h-10 items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/20 ${compact ? '' : 'w-full'}`}>
        <LogIn className="size-3.5" />{compact ? 'Entrar' : 'Iniciar sesión (nube)'}
      </button>

      {open && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="auth-title">
          <button className="absolute inset-0 bg-black/70 backdrop-blur-xs" aria-label="Cerrar" onClick={() => setOpen(false)} />
          <div className="rise relative w-full max-w-md rounded-2xl border border-zinc-800 bg-panel p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="auth-title" className="text-lg font-semibold">Tu cuenta de Hifa</h2>
                <p className="mt-1 text-sm text-zinc-400">Guarda tu Segundo Cerebro en la nube para acceder desde cualquier dispositivo.</p>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Cerrar" className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"><X className="size-4" /></button>
            </div>

            <AuthForm account={account} onDone={() => setOpen(false)} />
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
