// Vercel Serverless Function: POST /api/stt → transcripción con Sol (autenticada).
import { Sol } from 'buildsol'
import { createSttHandler } from '../server/stt.js'
import { authenticate } from '../server/auth.js'

let sol
const getSol = () => {
  if (!process.env.SOL_API_KEY) return null
  sol ??= new Sol({ apiKey: process.env.SOL_API_KEY, timeoutMs: 60_000, maxRetries: 0 })
  return sol
}

export default createSttHandler({ getSol, auth: (req) => authenticate(req, process.env) })
