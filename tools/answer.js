// The chatbot's one answer function. The typed path (api/chat.js) calls it today; the Week 7 voice
// route will call the same function, so both get the tool, the cap, and the check.
import { checkAnswer } from './check.js'
import { cleanHistory } from './history.js'
import { runLoop } from './loop.js'
import { openRouterClient } from './openrouter.js'
import { PROFILE_TEXT, SYSTEM } from './prompt.js'
import { REGISTRY } from './registry.js'

export const DEFAULT_MODEL = 'minimax/minimax-m3'
export const MAX_STEPS = 4

export async function answer(question, { client, model, registry = REGISTRY, maxSteps = MAX_STEPS, ctx = {}, today, history = [] } = {}) {
  today ??= new Date().toISOString().slice(0, 10)
  // Eval run 1: without a date, "what did he commit yesterday?" can't be answered.
  const dated = `Today's date is ${today}.`
  model ??= process.env.CHAT_MODEL || DEFAULT_MODEL
  client ??= openRouterClient(process.env.OPENROUTER_API_KEY)
  const started = Date.now()
  const r = await runLoop({ question, system: `${SYSTEM}\n\n${dated}`, client, model, registry, maxSteps, ctx, history: cleanHistory(history) })
  const yesterday = new Date(Date.parse(today) - 86_400_000).toISOString().slice(0, 10)
  // The history is deliberately not allowed text: a claim repeated from it still needs a source.
  const check = checkAnswer(r.answer, r.trace, `${PROFILE_TEXT} ${question} ${dated} Yesterday was ${yesterday}.`)
  if (!check.supported) console.warn('[chat] unsupported claims:', check.unsupported)
  return { ...r, model, check, seconds: Number(((Date.now() - started) / 1000).toFixed(2)) }
}
