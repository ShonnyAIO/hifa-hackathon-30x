// Graba el video demo de Hifa contra el servidor local (npm run dev en :5173), con una persona ficticia.
// Uso: node pitch/demo/record.mjs  → pitch/demo/out/raw.webm + timeline.json (cuándo empieza cada narración).
// El micrófono se simula con una nota generada por Sol; la cuenta se omite con modo local (/api/auth → configured:false).
import { chromium } from 'playwright-core'
import { readFileSync, mkdirSync, writeFileSync, readdirSync, renameSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const DIR = dirname(fileURLToPath(import.meta.url))
const BASE = process.env.HIFA_URL || 'http://localhost:5173'
const N = JSON.parse(readFileSync(join(DIR, 'narration.json'), 'utf8'))
const DUR = JSON.parse(readFileSync(join(DIR, 'audio/durations.json'), 'utf8'))
const OUT = join(DIR, 'out')
mkdirSync(OUT, { recursive: true })
const pw = join(homedir(), '.cache/ms-playwright')
const chromeDir = readdirSync(pw).filter((d) => /^chromium-\d+$/.test(d)).sort().at(-1)

const browser = await chromium.launch({
  executablePath: join(pw, chromeDir, 'chrome-linux64/chrome'),
  args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream'],
})
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: OUT, size: { width: 1280, height: 720 } }, locale: 'es-ES' })

// Micrófono simulado: devuelve la nota de voz generada por Sol como si fuera la voz de Valentina.
await ctx.route('**/__demo/voz.mp3', (r) => r.fulfill({ body: readFileSync(join(DIR, 'audio/pregunta_voz.mp3')), contentType: 'audio/mpeg' }))
await ctx.addInitScript(() => {
  navigator.mediaDevices.getUserMedia = async () => {
    const ac = new AudioContext()
    const buf = await ac.decodeAudioData(await (await fetch('/__demo/voz.mp3')).arrayBuffer())
    const src = ac.createBufferSource(); src.buffer = buf
    const dest = ac.createMediaStreamDestination(); src.connect(dest); src.start()
    return dest.stream
  }
})

const page = await ctx.newPage()
const t0 = Date.now()
const timeline = []
const sleep = (ms) => page.waitForTimeout(ms)

// Subtítulo, sello de datos ficticios y cursor visible, inyectados en la página (sobreviven con cada recarga).
async function overlay() {
  await page.evaluate(() => {
    if (document.getElementById('demo-cap')) return
    const css = document.createElement('style')
    css.textContent = `
      #demo-cap{position:fixed;left:calc(50% + 120px);bottom:14px;transform:translateX(-50%);z-index:9999;max-width:820px;padding:10px 20px;border-radius:14px;
        background:#09090B;border:1px solid rgba(16,185,129,.55);color:#fff;font:600 18px/1.35 'Plus Jakarta Sans Variable',system-ui;text-align:center;
        box-shadow:0 12px 40px rgba(0,0,0,.5);transition:opacity .25s}
      #demo-tag{position:fixed;top:12px;right:14px;z-index:9999;padding:5px 11px;border-radius:999px;background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.5);
        color:#fcd34d;font:600 12px 'Plus Jakarta Sans Variable',system-ui}
      #demo-cur{position:fixed;z-index:10000;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:transparent;border:3px solid #10b981;box-shadow:0 0 0 3px rgba(16,185,129,.25);
        pointer-events:none;transition:left .55s cubic-bezier(.2,.8,.2,1),top .55s cubic-bezier(.2,.8,.2,1),transform .15s;left:640px;top:360px}
      #demo-cur.tap{transform:scale(.6)}`
    document.head.append(css)
    const cap = Object.assign(document.createElement('div'), { id: 'demo-cap' }); cap.style.opacity = 0
    const tag = Object.assign(document.createElement('div'), { id: 'demo-tag', textContent: 'Demo con datos ficticios' })
    const cur = Object.assign(document.createElement('div'), { id: 'demo-cur' })
    document.body.append(cap, tag, cur)
  })
}
// En pantallas con campo de texto abajo, el subtítulo va arriba para no taparlo.
const TOP = new Set(['cv', 'entrevista', 'preguntar', 'conversar'])
const caption = (text, top = false) => page.evaluate(({ t, top }) => {
  const c = document.getElementById('demo-cap'); c.textContent = t; c.style.opacity = t ? 1 : 0
  c.style.top = top ? '12px' : 'auto'; c.style.bottom = top ? 'auto' : '14px'
}, { t: text, top })

async function tap(locator) {
  await locator.scrollIntoViewIfNeeded()
  const b = await locator.boundingBox()
  await page.evaluate(({ x, y }) => { const c = document.getElementById('demo-cur'); c.style.left = x + 'px'; c.style.top = y + 'px' }, { x: b.x + b.width / 2, y: b.y + b.height / 2 })
  await sleep(600)
  await page.evaluate(() => document.getElementById('demo-cur').classList.add('tap'))
  await locator.click()
  await sleep(150)
  await page.evaluate(() => document.getElementById('demo-cur').classList.remove('tap'))
}

// Cada segmento: muestra el subtítulo, anota cuándo empieza su narración y dura al menos lo que dura el audio.
async function segment(id, action = async () => {}) {
  const seg = N.segments.find((s) => s.id === id)
  await overlay()
  const start = (Date.now() - t0) / 1000
  timeline.push({ id, start })
  await caption(seg.caption, TOP.has(id))
  await action()
  const left = start + DUR[id] + 0.5 - (Date.now() - t0) / 1000
  if (left > 0) await sleep(left * 1000)
  console.log(`${id}: ${start.toFixed(1)} s`)
}

const P = N.persona

// 1. Bienvenida real (Supabase configurado, sin sesión).
await page.goto(`${BASE}/#/inicio`)
await page.getByText('Crea tu Clon o mira cómo funciona').waitFor()
await sleep(400)
await segment('bienvenida')

// 2. Modo local para la grabación: sin cuenta, la app muestra directo la creación del Clon.
await page.route('**/api/auth', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: { configured: false } }) : r.continue()))
await page.reload()
await page.getByText('¿Cómo quieres empezar?').waitFor()
await segment('elegir', async () => {
  await sleep(2500)
  await tap(page.getByRole('button', { name: /Subir mi CV/ }))
})

await segment('cv', async () => {
  const area = page.getByPlaceholder('Experiencia, educación, habilidades…')
  await tap(area)
  await area.fill(P.cv)
  await sleep(1200)
  await tap(page.getByRole('button', { name: 'Armar mi cerebro con este CV' }))
})

await segment('borrador', async () => {
  await page.getByText(/Armamos un borrador con tu CV/).waitFor({ timeout: 90_000 })
  await sleep(2500)
  await tap(page.getByRole('button', { name: /Continuar/ }))
  await sleep(1800)
  await tap(page.getByRole('button', { name: /Continuar/ }))
})

await segment('entrevista', async () => {
  const q = page.getByText(/no volverías a tomar/).first()
  await q.scrollIntoViewIfNeeded()
  const area = q.locator('xpath=following::textarea[1]')
  await tap(area)
  await area.pressSequentially(P.arrepentimiento, { delay: 12 })
  await sleep(600)
  await tap(page.getByRole('button', { name: /Activar mi Clon/ }))
})

await segment('inicio', async () => { await page.getByText(/Hola, Valentina/).waitFor(); await page.evaluate(() => scrollTo(0, 0)) })

await page.goto(`${BASE}/#/preguntar`)
await segment('preguntar', async () => {
  const input = page.locator('#ask-input')
  await tap(input)
  await input.pressSequentially(P.pregunta, { delay: 18 })
  await input.press('Enter')
  await page.locator('.border-violet-500\\/60').first().waitFor({ timeout: 90_000 })
  await sleep(3500)
})

await page.goto(`${BASE}/#/conversar`)
await segment('conversar', async () => {
  const mic = page.getByRole('button', { name: /Hablar con/ })
  await tap(mic)
  await sleep((DUR.pregunta_voz + 0.6) * 1000)
  await tap(page.getByRole('button', { name: /Enviar nota/ }))
  await page.locator('.border-violet-500\\/60').first().waitFor({ timeout: 90_000 })
  await page.locator('aside li input[type=checkbox]').first().waitFor({ timeout: 60_000 }).catch(() => {})
  await sleep(3000)
})
timeline.push({ id: 'pregunta_voz', start: timeline.at(-1).start + 0.8 }) // la nota suena al tocar el micrófono

await segment('confidencial', async () => {
  await tap(page.getByText('IA conectada').first())
  await sleep(4000)
  await page.keyboard.press('Escape')
})

await page.goto(`${BASE}/#/inicio`)
await segment('cierre', async () => { await sleep(500) })
await caption('')
await sleep(800)

writeFileSync(join(DIR, 'out/timeline.json'), JSON.stringify(timeline, null, 1))
const video = page.video()
await ctx.close()
renameSync(await video.path(), join(OUT, 'raw.webm'))
await browser.close()
console.log('listo:', join(OUT, 'raw.webm'))
