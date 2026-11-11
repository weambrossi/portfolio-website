// The chatbot's one answer function. The typed path (api/chat.js) calls it today; the Week 7 voice
// route will call the same function, so both get the tool, the cap, and the check.
import { checkAnswer } from './check.js'
import { runLoop } from './loop.js'
import { openRouterClient } from './openrouter.js'
import { PROFILE_TEXT, SYSTEM } from './prompt.js'
import { REGISTRY } from './registry.js'

export const DEFAULT_MODEL = 'minimax/minimax-m3'
export const MAX_STEPS = 4

export async function answer(question, { client, model, registry = REGISTRY, maxSteps = MAX_STEPS, ctx = {} } = {}) {
  model ??= process.env.CHAT_MODEL || DEFAULT_MODEL
  client ??= openRouterClient(process.env.OPENROUTER_API_KEY)
  const started = Date.now()
  const r = await runLoop({ question, system: SYSTEM, client, model, registry, maxSteps, ctx })
  const check = checkAnswer(r.answer, r.trace, PROFILE_TEXT)
  if (!check.supported) console.warn('[chat] unsupported claims:', check.unsupported)
  return { ...r, model, check, seconds: Number(((Date.now() - started) / 1000).toFixed(2)) }
}
