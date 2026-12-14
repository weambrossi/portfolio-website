// The chatbot's one answer function. The typed path (api/chat.js) calls it today; the Week 7 voice
// route will call the same function, so both get the tool, the cap, and the check.
import { checkAnswer } from './check.js'
import { cleanHistory } from './history.js'
import { runLoop } from './loop.js'
import { openRouterClient } from './openrouter.js'
import { PROFILE, PROFILE_TEXT, SYSTEM } from './prompt.js'
import { REGISTRY } from './registry.js'
import { indexProfile, parseReply } from './sources.js'

const SOURCE_INDEX = indexProfile(PROFILE)
export const DEFAULT_MODEL = 'minimax/minimax-m3'
export const MAX_STEPS = 4
// The Week 7 voice route asks for this; api/voice.js still enforces it in code with speakable().
export const SPOKEN = 'This answer will be read aloud: at most three short sentences, plain words, no markdown, no lists, no URLs.'

export async function answer(question, { client, model, registry = REGISTRY, maxSteps = MAX_STEPS, ctx = {}, today, history = [], spoken = false } = {}) {
  today ??= new Date().toISOString().slice(0, 10)
  // Eval run 1: without a date, "what did he commit yesterday?" can't be answered.
  const dated = `Today's date is ${today}.`
  model ??= process.env.CHAT_MODEL || DEFAULT_MODEL
  client ??= openRouterClient(process.env.OPENROUTER_API_KEY)
  const started = Date.now()
  const system = `${SYSTEM}\n\n${dated}${spoken ? `\n\n${SPOKEN}` : ''}`
  const r = await runLoop({ question, system, client, model, registry, maxSteps, ctx, history: cleanHistory(history) })
  // The model replies {"answer","sources"} (spec §15); a program answer (cap, broken reply) has no sources.
  const { answer: text, sources } = r.stoppedBy === 'answer' ? parseReply(r.answer, SOURCE_INDEX) : { answer: r.answer, sources: [] }
  const yesterday = new Date(Date.parse(today) - 86_400_000).toISOString().slice(0, 10)
  // The history is deliberately not allowed text: a claim repeated from it still needs a source.
  const check = checkAnswer(text, r.trace, `${PROFILE_TEXT} ${question} ${dated} Yesterday was ${yesterday}.`)
  if (!check.supported) console.warn(`[chat] ${check.unsupported.length} unsupported claim(s)`) // not the text: it can echo the visitor's question
  for (const t of r.trace) {
    if (t.broken) console.warn(`[chat] broken reply at step ${t.step}: finish=${t.finish} tokens=${t.tokens} reasoning=${t.reasoningTokens}`)
  }
  return { ...r, answer: text, sources, model, check, seconds: Number(((Date.now() - started) / 1000).toFixed(2)) }
}
