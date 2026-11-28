// Vercel Serverless Function: GET/POST /api/connectors → Slack, Google Drive, Gmail.
import { createConnectorsHandler } from '../server/connectors.js'
import { authenticate } from '../server/auth.js'

const handler = createConnectorsHandler({
  getConfig: () => ({
    slackToken: process.env.SLACK_BOT_TOKEN || '',
    googleToken: process.env.GOOGLE_ACCESS_TOKEN || '',
  }),
  auth: (req) => authenticate(req, process.env),
})

export default handler
