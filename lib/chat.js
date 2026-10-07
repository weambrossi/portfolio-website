// One question in, one checked answer out. Shared by the Vercel function and
// the eval script, so the eval tests exactly what visitors get.
import { createRequire } from 'node:module'
import { buildMessages, validIds } from './prompt.js'
import { checkReply, FALLBACK, parseReply } from './validate.js'

// require() rather than a JSON import so Vercel's file tracer bundles it.
const profile = createRequire(import.meta.url)('../src/profile.json')
const ids = validIds(profile)

export const DEFAULT_MODEL = 'minimax/minimax-m3'
export const MAX_QUESTION = 500
const URL = 'https://openrouter.ai/api/v1/chat/completions'
// Room for models that reason before answering (Week 3: a low cap left
// content empty with finish_reason "length").
const MAX_TOKENS = 2000
const TIMEOUT_MS = 30000

export class ChatError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function cleanQuestion(raw) {
  const question = typeof raw === 'string' ? raw.trim() : ''
  if (!question) throw new ChatError(400, 'Ask a question.')
  if (question.length > MAX_QUESTION) throw new ChatError(400, `Keep questions under ${MAX_QUESTION} characters.`)
  return question
}

export async function ask(rawQuestion, { key, model = DEFAULT_MODEL } = {}) {
  const question = cleanQuestion(rawQuestion)
  if (!key) {
    console.error('OPENROUTER_API_KEY is not set')
    throw new ChatError(500, 'The chat is not configured yet.')
  }

  let res
  try {
    res = await fetch(URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: buildMessages(question, profile),
        temperature: 0,
        max_tokens: MAX_TOKENS,
        usage: { include: true }, // token counts and cost, for the eval
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (err) {
    console.error('OpenRouter request failed:', err.name, err.message)
    throw new ChatError(502, 'The chat service is not responding. Try again in a moment.')
  }
  if (!res.ok) {
    console.error('OpenRouter error', res.status, (await res.text()).slice(0, 500))
    throw new ChatError(502, 'The chat service returned an error. Try again in a moment.')
  }

  const data = await res.json()
  const choice = data.choices?.[0]
  const content = choice?.message?.content
  const checked = content
    ? checkReply(parseReply(content), ids)
    : { answer: FALLBACK, sources: [], kind: 'declined', problem: `empty (${choice?.finish_reason ?? 'no choice'})` }

  return { ...checked, model: data.model ?? model, usage: data.usage, raw: content }
}
