// Vercel Serverless Function: POST /api/tts (autenticado cuando Supabase o HIFA_API_TOKEN está activo).
import { Sol } from 'buildsol'
import { createTtsHandler } from '../server/tts.js'
import { authenticate } from '../server/auth.js'

let sol
const getSol = () => {
  if (!process.env.SOL_API_KEY) return null
  sol ??= new Sol({ apiKey: process.env.SOL_API_KEY, timeoutMs: 30_000, maxRetries: 0 })
  return sol
}

const tts = createTtsHandler({ getSol })

export default async function handler(req, res) {
  const id = await authenticate(req, process.env)
  if (!id.ok) {
    res.statusCode = id.status || 401
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ error: { code: id.code, message: id.message } }))
    return
  }
  return tts(req, res)
}
