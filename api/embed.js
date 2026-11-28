// Vercel Serverless Function: POST /api/embed → búsqueda semántica con embeddings.
import { createEmbedHandler } from '../server/embed.js'
import { authenticate } from '../server/auth.js'

const handler = createEmbedHandler({
  getConfig: () => ({
    url: process.env.EMBEDDINGS_API_URL || process.env.SHONNY_PROXY_URL || '',
    token: process.env.EMBEDDINGS_API_KEY || process.env.SHONNY_PROXY_TOKEN || '',
    model: process.env.EMBEDDINGS_MODEL || 'text-embedding-3-small',
  }),
  auth: (req) => authenticate(req, process.env),
})

export default handler
