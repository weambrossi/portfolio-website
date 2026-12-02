// POST /api/chat {"question"} -> {answer, trace, stoppedBy, cost, check}
// Vercel Node function. Also served in dev by the middleware in vite.config.js.
import { answer } from '../tools/answer.js'
import { cleanHistory } from '../tools/history.js'

const MAX_LEN = 500

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' })

  const body = req.body ?? (await readJson(req))
  const question = typeof body?.question === 'string' ? body.question.trim() : ''
  if (!question || question.length > MAX_LEN) {
    return send(res, 400, { error: `Ask a question between 1 and ${MAX_LEN} characters.` })
  }
  if (!process.env.OPENROUTER_API_KEY) {
    console.error('[chat] OPENROUTER_API_KEY is not set')
    return send(res, 500, { error: 'The chatbot is not configured yet.' })
  }

  try {
    const r = await answer(question, { history: cleanHistory(body?.history) }) // bad history is dropped, not a 400
    return send(res, 200, { answer: r.answer, sources: r.sources, trace: r.trace, stoppedBy: r.stoppedBy, cost: r.cost, check: r.check })
  } catch (e) {
    console.error('[chat]', e.message)
    return send(res, 502, { error: "I couldn't reach the model just now. Try again in a moment." })
  }
}

function send(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(data))
}

async function readJson(req) {
  let raw = ''
  for await (const chunk of req) raw += chunk
  try {
    return JSON.parse(raw || '{}')
  } catch {
    return {}
  }
}
