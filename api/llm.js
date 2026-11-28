// Vercel Serverless Function: GET/POST /api/llm → ShonnyProxy desde el servidor.
import { createLlmHandler, llmConfig } from '../server/llm.js'
import { authenticate } from '../server/auth.js'

const handler = createLlmHandler({
  getConfig: () => llmConfig(process.env),
  auth: (req) => authenticate(req, process.env),
})

export default handler
