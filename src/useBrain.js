import { useEffect, useState } from 'react'
import { STORAGE_KEY, EMPTY, validateBrain } from './brain'

function load() {
  try { return validateBrain(JSON.parse(localStorage.getItem(STORAGE_KEY))) } catch { return EMPTY }
}

// Estado del cerebro compartido por toda la app: persiste en este navegador y se exporta/importa en JSON.
export function useBrain() {
  const [brain, setBrain] = useState(load)
  const [error, setError] = useState(null)
  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(brain)) }, [brain])

  const update = (fn) => setBrain((b) => ({ ...b, ...fn(b) }))
  const importFile = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > 5e6) return setError('El archivo supera 5 MB.')
    file.text().then((t) => { setBrain(validateBrain(JSON.parse(t))); setError(null) })
      .catch((err) => setError(err instanceof SyntaxError ? 'El archivo no es un JSON válido.' : err.message))
  }
  const exportFile = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(brain, null, 2)], { type: 'application/json' }))
    const name = brain.profile?.name.toLowerCase().replace(/\s+/g, '-') || 'vacio'
    Object.assign(document.createElement('a'), { href: url, download: `cerebro-${name}.json` }).click()
    URL.revokeObjectURL(url)
  }
  const reset = () => {
    if (confirm('Vas a borrar tu cerebro de este navegador. No se puede deshacer: exporta antes si quieres conservarlo.')) setBrain(EMPTY)
  }
  return { brain, setBrain, update, importFile, exportFile, reset, error, setError }
}

// Rutas con hash (#/preguntar): el botón Atrás y los enlaces directos funcionan sin servidor.
export function useRoute(fallback) {
  const read = () => decodeURIComponent(location.hash.replace(/^#\/?/, '')) || fallback
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const on = () => { setRoute(read()); window.scrollTo({ top: 0 }) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  })
  return [route, (to) => { location.hash = `/${to}` }]
}
