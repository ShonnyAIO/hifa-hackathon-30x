// Vercel Serverless Function: GET/POST /api/auth → inicio de sesión y registro con Supabase Auth.
import { createSessionHandler } from '../server/session.js'

const handler = createSessionHandler({
  getConfig: () => ({
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseAnon: process.env.SUPABASE_ANON_KEY || '',
  }),
})

export default handler
