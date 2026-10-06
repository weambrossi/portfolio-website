// POST /api/chat  {"question": string}  ->  {"answer", "sources", "kind"}
// The OpenRouter key and model come from Vercel environment variables and
// never reach the browser.
import { ask, ChatError } from '../lib/chat.js'

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

export async function POST(request) {
  let body
  try {
    body = await request.json()
  } catch {
    return json(400, { error: 'Send JSON like {"question": "Where does Ethan work?"}.' })
  }

  try {
    const { answer, sources, kind } = await ask(body?.question, {
      key: process.env.OPENROUTER_API_KEY,
      model: process.env.CHAT_MODEL || undefined,
    })
    return json(200, { answer, sources, kind })
  } catch (err) {
    if (err instanceof ChatError) return json(err.status, { error: err.message })
    console.error('Unexpected chat error:', err)
    return json(500, { error: 'Something went wrong.' })
  }
}
