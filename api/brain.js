// Vercel Serverless Function: GET/PUT /api/brain → PostgreSQL (Supabase / Neon) por usuario.
import { createBrainStoreHandler } from '../server/brain-store.js'
import { authenticate } from '../server/auth.js'

const handler = createBrainStoreHandler({
  getConfig: () => ({
    supabaseUrl: process.env.SUPABASE_URL || '',
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  }),
  auth: (req) => authenticate(req, process.env, { requireAuth: true }),
})

export default handler
