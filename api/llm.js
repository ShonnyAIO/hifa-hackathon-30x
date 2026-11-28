// Vercel Serverless Function: GET/POST /api/llm → ShonnyProxy desde el servidor.
import { createLlmHandler } from '../server/llm.js'
import { authenticate } from '../server/auth.js'

const handler = createLlmHandler({
  getConfig: () => ({
    url: process.env.SHONNY_PROXY_URL || 'http://localhost:3000',
    token: process.env.SHONNY_PROXY_TOKEN || '',
  }),
  auth: (req) => authenticate(req, process.env),
})

export default handler
