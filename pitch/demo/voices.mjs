// Genera la narración con Sol a través del servidor local (/api/tts, npm run dev en :5173).
// Uso: node pitch/demo/voices.mjs → pitch/demo/audio/*.mp3 + durations.json
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const DIR = dirname(fileURLToPath(import.meta.url))
const N = JSON.parse(readFileSync(join(DIR, 'narration.json'), 'utf8'))
const items = [...N.segments.map((s) => [s.id, s.voice]), ['pregunta_voz', N.persona.nota_de_voz]]
mkdirSync(join(DIR, 'audio'), { recursive: true })
const dur = {}
for (const [id, text] of items) {
  const r = await fetch(`${process.env.HIFA_URL || 'http://localhost:5173'}/api/tts`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) })
  if (!r.ok) throw new Error(`${id}: /api/tts respondió ${r.status}`)
  const file = join(DIR, `audio/${id}.mp3`)
  writeFileSync(file, Buffer.from(await r.arrayBuffer()))
  dur[id] = Number(Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString()).toFixed(2))
  console.log(id, dur[id], 's')
}
writeFileSync(join(DIR, 'audio/durations.json'), JSON.stringify(dur, null, 1))
