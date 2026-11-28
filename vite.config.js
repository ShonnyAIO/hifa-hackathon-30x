import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
import { Sol } from 'buildsol'
import { createTtsHandler } from './server/tts.js'
import { createSttHandler } from './server/stt.js'
import { createLlmHandler } from './server/llm.js'
import { createEmbedHandler } from './server/embed.js'
import { createBrainStoreHandler } from './server/brain-store.js'
import { createConnectorsHandler } from './server/connectors.js'
import { createSessionHandler } from './server/session.js'
import { authenticate } from './server/auth.js'

// Backend local montado en el servidor de Vite (npm run dev / npm run preview).
// Todas las claves viven aquí en Node; ninguna lleva prefijo VITE_, así que nunca entran al bundle del navegador.
function hifaApi(env) {
  let sol
  const getSol = () => {
    if (!env.SOL_API_KEY) return null
    sol ??= new Sol({ apiKey: env.SOL_API_KEY, timeoutMs: 30_000, maxRetries: 0 })
    return sol
  }
  const auth = (req) => authenticate(req, env)
  const tts = createTtsHandler({ getSol })
  const stt = createSttHandler({ getSol, auth })
  const llm = createLlmHandler({
    getConfig: () => ({ url: env.SHONNY_PROXY_URL || 'http://localhost:3000', token: env.SHONNY_PROXY_TOKEN || '' }),
    auth,
  })
  const embed = createEmbedHandler({
    getConfig: () => ({
      url: env.EMBEDDINGS_API_URL || env.SHONNY_PROXY_URL || '',
      token: env.EMBEDDINGS_API_KEY || env.SHONNY_PROXY_TOKEN || '',
      model: env.EMBEDDINGS_MODEL || 'text-embedding-3-small',
    }),
    auth,
  })
  const brain = createBrainStoreHandler({
    getConfig: () => ({ supabaseUrl: env.SUPABASE_URL || '', serviceKey: env.SUPABASE_SERVICE_ROLE_KEY || '' }),
    auth: (req) => authenticate(req, env, { requireAuth: true }),
  })
  const connectors = createConnectorsHandler({
    getConfig: () => ({ slackToken: env.SLACK_BOT_TOKEN || '', googleToken: env.GOOGLE_ACCESS_TOKEN || '' }),
    auth,
  })
  const session = createSessionHandler({
    getConfig: () => ({ supabaseUrl: env.SUPABASE_URL || '', supabaseAnon: env.SUPABASE_ANON_KEY || '' }),
  })

  // sin return: Vite trataría la función devuelta como hook posterior y el servidor no arrancaría.
  const mount = (server) => {
    server.middlewares.use('/api/tts', tts)
    server.middlewares.use('/api/stt', stt)
    server.middlewares.use('/api/llm', llm)
    server.middlewares.use('/api/embed', embed)
    server.middlewares.use('/api/brain', brain)
    server.middlewares.use('/api/connectors', connectors)
    server.middlewares.use('/api/auth', session)
  }
  return { name: 'hifa-api', configureServer: mount, configurePreviewServer: mount }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), hifaApi(loadEnv(mode, process.cwd(), ''))],
}))
