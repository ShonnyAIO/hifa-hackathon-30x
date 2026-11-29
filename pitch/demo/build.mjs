// Monta el video final: grabación + narración de Sol en el momento exacto de cada segmento (out/timeline.json).
// Uso: node pitch/demo/build.mjs → pitch/Hifa-Demo.mp4
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const DIR = dirname(fileURLToPath(import.meta.url))
const timeline = JSON.parse(readFileSync(join(DIR, 'out/timeline.json'), 'utf8'))
const DUR = JSON.parse(readFileSync(join(DIR, 'audio/durations.json'), 'utf8'))
const at = Object.fromEntries(timeline.map((t) => [t.id, t.start]))
// En Conversar suena primero la nota de voz de Valentina y después la narración.
at.conversar = at.pregunta_voz + DUR.pregunta_voz + 0.3

const ids = Object.keys(at)
const inputs = ids.flatMap((id) => ['-i', join(DIR, `audio/${id}.mp3`)])
const delays = ids.map((id, i) => `[${i + 1}:a]adelay=${Math.round(at[id] * 1000)}:all=1[a${i}]`)
const mix = `${ids.map((_, i) => `[a${i}]`).join('')}amix=inputs=${ids.length}:normalize=0,loudnorm=I=-16:TP=-1.5[aout]`
const end = at.cierre + DUR.cierre + 1.2

execFileSync('ffmpeg', [
  '-y', '-loglevel', 'error', '-i', join(DIR, 'out/raw.webm'), ...inputs,
  '-filter_complex', [...delays, mix].join(';'),
  '-map', '0:v', '-map', '[aout]', '-t', end.toFixed(2),
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30',
  '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart',
  join(DIR, '../Hifa-Demo.mp4'),
], { stdio: 'inherit' })
console.log(`listo: pitch/Hifa-Demo.mp4 (${end.toFixed(1)} s)`)
for (const id of ids) console.log(`  ${id.padEnd(14)} ${at[id].toFixed(1)} s → ${(at[id] + DUR[id]).toFixed(1)} s`)
