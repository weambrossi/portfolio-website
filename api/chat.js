// POST /api/chat {"question"} -> {answer, trace, stoppedBy, cost, check}
// Vercel Node function. Also served in dev by the middleware in vite.config.js.
import { answer } from '../tools/answer.js'
import { cleanHistory } from '../tools/history.js'
import { admit, budget, log } from '../tools/limits.js'

const MAX_LEN = 500

export default async function handler(req, res) {
  const t0 = Date.now()
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' })
  const refused = admit(req, 'chat') // origin, rate limit, daily cap: before anything is read or billed
  if (refused) {
    if (refused.retryAfter) res.setHeader('Retry-After', String(refused.retryAfter))
    log({ route: 'chat', status: refused.status, reason: refused.reason, ms: Date.now() - t0 })
    return send(res, refused.status, { error: refused.error })
  }

  const body = req.body ?? (await readJson(req))
  const question = typeof body?.question === 'string' ? body.question.trim() : ''
  if (!question || question.length > MAX_LEN) {
    log({ route: 'chat', status: 400, reason: 'length', ms: Date.now() - t0 })
    return send(res, 400, { error: `Ask a question between 1 and ${MAX_LEN} characters.` })
  }
  if (!process.env.OPENROUTER_API_KEY) {
    console.error('[chat] OPENROUTER_API_KEY is not set')
    return send(res, 500, { error: 'The chatbot is not configured yet.' })
  }

  try {
    const r = await answer(question, { history: cleanHistory(body?.history) }) // bad history is dropped, not a 400
    budget.add(r.cost)
    log({ route: 'chat', status: 200, ms: Date.now() - t0, cost: r.cost, questionChars: question.length, stoppedBy: r.stoppedBy })
    return send(res, 200, { answer: r.answer, sources: r.sources, trace: r.trace, stoppedBy: r.stoppedBy, cost: r.cost, check: r.check })
  } catch (e) {
    console.error('[chat]', e.message)
    log({ route: 'chat', status: 502, ms: Date.now() - t0, questionChars: question.length })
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
