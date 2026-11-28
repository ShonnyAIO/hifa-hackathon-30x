import { useCallback, useEffect, useState } from 'react'
import { TrendingUp, RefreshCw, Star, MessageSquare, BookmarkPlus, Check, ExternalLink, Sparkles } from 'lucide-react'
import { uid } from '../../brain'
import { Card, Badge, Button, Thinking, inputCls } from '../../ui'
import { persona } from '../../llm'
import { useAI, AIResult } from './ai'

const WEEK = 7 * 864e5

// Fuentes públicas sin API key y con CORS: Hacker News (Algolia) y GitHub Search.
async function fetchTrends(q) {
  const since = Math.floor((Date.now() - WEEK) / 1000)
  const date = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10)
  const [hn, gh] = await Promise.allSettled([
    fetch(`https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(q)}&tags=story&numericFilters=created_at_i>${since}&hitsPerPage=8`).then((r) => r.ok ? r.json() : Promise.reject(r.status)),
    fetch(`https://api.github.com/search/repositories?q=${encodeURIComponent(`${q} created:>${date}`)}&sort=stars&order=desc&per_page=6`).then((r) => r.ok ? r.json() : Promise.reject(r.status)),
  ])
  const items = [
    ...(hn.status === 'fulfilled' ? hn.value.hits.map((h) => ({ id: 'hn' + h.objectID, src: 'Hacker News', title: h.title, url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`, score: h.points, sub: `${h.num_comments ?? 0} comentarios`, date: h.created_at })) : []),
    ...(gh.status === 'fulfilled' ? gh.value.items.map((r) => ({ id: 'gh' + r.id, src: 'GitHub', title: `${r.full_name}${r.description ? ' — ' + r.description : ''}`, url: r.html_url, score: r.stargazers_count, sub: r.language || 'repo', date: r.created_at })) : []),
  ].sort((a, b) => b.score - a.score)
  if (hn.status === 'rejected' && gh.status === 'rejected') throw new Error('Sin conexión con las fuentes')
  return items
}

export default function Trends({ brain, update }) {
  const topics = [...new Set([...brain.profile.interests, ...brain.skills.map((s) => s.name)])].slice(0, 12)
  const [topic, setTopic] = useState(topics[0] || 'inteligencia artificial')
  const [custom, setCustom] = useState('')
  const [state, setState] = useState({ loading: false, items: [], error: null, at: null })
  const [saved, setSaved] = useState([])
  const ai = useAI()

  const load = useCallback(async (q) => {
    setState((s) => ({ ...s, loading: true, error: null }))
    try { setState({ loading: false, items: await fetchTrends(q), error: null, at: new Date() }) }
    catch (e) { setState((s) => ({ ...s, loading: false, error: e.message })) }
  }, [])

  useEffect(() => {
    load(topic)
    const t = setInterval(() => load(topic), 5 * 60 * 1000) // refresco cada 5 min mientras la pestaña está abierta
    return () => clearInterval(t)
  }, [topic, load])

  const explain = () => ai.run([{ role: 'system', content: persona(brain.profile) }, { role: 'user', content: `FUENTES (tendencias reales sobre "${topic}"):\n${state.items.slice(0, 12).map((it, i) => `[${i + 1}] ${it.src}: ${it.title} (${it.score})`).join('\n')}\n\nMis habilidades: ${brain.skills.map((s) => s.name).join(', ') || 'no registradas'}.\nExplícame en 3 viñetas qué patrón ves en estas tendencias y qué significa para mi rol, citando [n]. Cierra con 1 acción concreta para esta semana.` }])
  const save = (it) => {
    update((b) => ({ memories: [{ id: uid(), type: 'tendencia', text: `${it.title} (${it.src}, ${it.score} ${it.src === 'GitHub' ? 'estrellas' : 'puntos'})`, tags: [topic], date: new Date().toISOString(), source: it.url }, ...b.memories] }))
    setSaved([...saved, it.id])
  }

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center gap-2">
        <p className="flex items-center gap-2 text-sm font-medium"><TrendingUp className="size-4 text-emerald-400" />Tendencias en tiempo real</p>
        <span className="text-xs text-zinc-400">{state.at ? `Actualizado ${state.at.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })} · se refresca cada 5 min` : ''}</span>
        <Button variant="ghost" className="ml-auto !py-1" onClick={() => load(topic)} disabled={state.loading}><RefreshCw className={`size-4 ${state.loading ? 'animate-spin' : ''}`} />Actualizar</Button>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {topics.map((t) => (
          <button key={t} onClick={() => setTopic(t)} aria-pressed={topic === t}
            className={`rounded-md border px-2.5 py-1 text-xs ${topic === t ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-200' : 'border-zinc-800 text-zinc-400 hover:text-zinc-200'}`}>{t}</button>
        ))}
        <form onSubmit={(e) => { e.preventDefault(); if (custom.trim()) setTopic(custom.trim()) }} className="flex gap-1.5">
          <input className={`${inputCls} !w-44 !py-1 text-xs`} value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Otro tema..." aria-label="Buscar otro tema" />
        </form>
      </div>
      <p className="mt-2 text-xs text-zinc-400">Fuentes públicas: Hacker News (última semana) y GitHub (repos nuevos del último mes). Los términos en inglés suelen dar más resultados.</p>

      {state.items.length > 0 && (
        <div className="mt-3">
          <Button variant="neural" className="!py-1.5" disabled={ai.loading} onClick={explain}><Sparkles className="size-4" />¿Qué significa para mí?</Button>
          <AIResult ai={ai} label="Lectura de tendencias" />
        </div>
      )}

      <div className="mt-4">
        {state.loading && !state.items.length && <Thinking text={`Indagando tendencias sobre "${topic}"...`} />}
        {state.error && <p className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-3 text-sm text-rose-200">No pude consultar las fuentes ({state.error}). Revisa tu conexión e intenta de nuevo.</p>}
        {!state.loading && !state.error && !state.items.length && <p className="text-sm text-zinc-400">Sin resultados recientes para "{topic}". Prueba con un término más general o en inglés.</p>}
        <ul className="space-y-2">
          {state.items.map((it) => (
            <li key={it.id} className="rise flex items-start gap-3 rounded-lg border border-zinc-800 p-3">
              <div className="flex w-14 shrink-0 flex-col items-center text-xs text-zinc-400"><Star className="size-4 text-amber-300" /><span className="tabular-nums">{it.score.toLocaleString('es')}</span></div>
              <div className="min-w-0 flex-1">
                <a href={it.url} target="_blank" rel="noreferrer" className="text-sm text-zinc-100 hover:text-emerald-300">{it.title}<ExternalLink className="ml-1 inline size-3 text-zinc-400" /></a>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
                  <Badge tone={it.src === 'GitHub' ? 'neural' : 'amber'}>{it.src}</Badge>
                  {it.src === 'Hacker News' && <MessageSquare className="size-3" />}{it.sub} · {new Date(it.date).toLocaleDateString('es', { day: 'numeric', month: 'short' })}
                </div>
              </div>
              <button onClick={() => save(it)} disabled={saved.includes(it.id)} aria-label="Guardar en mi memoria" className="text-zinc-400 hover:text-emerald-300 disabled:text-emerald-400">
                {saved.includes(it.id) ? <Check className="size-4" /> : <BookmarkPlus className="size-4" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  )
}
