// The tool loop: send with tools, run (or refuse) what the model asked for, send each result back,
// repeat until the model answers or the step cap trips. Each step is one billed chat call.
import { REGISTRY, runTool, toolSchemas } from './registry.js'
import { EMPTY_ANSWER, isBrokenReply } from './sources.js'

export const CAP_ANSWER = "I couldn't finish looking that up. Try asking about one repository at a time."
// A broken reply is asked for again only this early: api/chat.js is stopped at 30 s (vercel.json).
export const RETRY_WITHIN_MS = 15_000

// client: anything with `async chat(body)` returning an OpenRouter/OpenAI chat-completions JSON reply.
export async function runLoop({ question, system, client, model, registry = REGISTRY, maxSteps = 4, retryWithinMs = RETRY_WITHIN_MS, ctx = {}, request = {}, history = [] }) {
  const tools = toolSchemas(registry)
  // Earlier turns of this visit (spec §9), oldest first, then the new question.
  const earlier = history.flatMap((t) => [{ role: 'user', content: t.question }, { role: 'assistant', content: t.answer }])
  const messages = [{ role: 'system', content: system }, ...earlier, { role: 'user', content: question }]
  const trace = []
  const pending = []
  let cost = 0
  let steps = 0
  let retried = false
  const started = Date.now()

  const done = (answer, stoppedBy) => ({ answer, stoppedBy, trace, steps, cost: Number(cost.toFixed(6)), pending })

  for (let step = 1; step <= maxSteps; step++) {
    const t0 = Date.now()
    const res = await client.chat({ model, messages, tools, max_tokens: 1500, ...request })
    steps = step
    cost += res.usage?.cost ?? 0
    const choice = res.choices?.[0] ?? {}
    const msg = choice.message ?? {}
    const calls = msg.tool_calls ?? []

    if (!calls.length) { // the model answered: the loop is done, unless the reply is broken
      const text = (msg.content ?? '').trim()
      const broken = isBrokenReply(text) || (!text && choice.finish_reason === 'length')
      trace.push({
        step, answered: !broken, ...(broken ? { broken } : {}), finish: choice.finish_reason,
        tokens: res.usage?.completion_tokens, reasoningTokens: res.usage?.completion_tokens_details?.reasoning_tokens,
        seconds: secs(t0),
      })
      if (!broken) return done(text || EMPTY_ANSWER, 'answer')
      // Spec §15: the same request once more, as a normal step; then the program's sentence.
      if (retried || step === maxSteps || Date.now() - started > retryWithinMs) return done(EMPTY_ANSWER, 'broken')
      retried = true
      continue
    }

    // Record the request exactly as the model made it (reasoning models need their reasoning back).
    messages.push({
      role: 'assistant',
      content: msg.content ?? '',
      tool_calls: calls.map((tc) => ({ id: tc.id, type: 'function', function: { name: tc.function.name, arguments: tc.function.arguments } })),
      ...(msg.reasoning_details ? { reasoning_details: msg.reasoning_details } : {}),
    })
    for (const tc of calls) { // one result per call, in order
      const result = await runTool(tc.function.name, tc.function.arguments, registry, ctx)
      if (result.pending) pending.push(result.pending)
      trace.push({ step, tool: tc.function.name, arguments: tc.function.arguments, result, seconds: secs(t0) })
      messages.push({ role: 'tool', tool_call_id: tc.id, content: JSON.stringify(result) })
    }
  }
  // The cap: the model never stopped asking. The answer is the program's, not the model's.
  return done(CAP_ANSWER, 'cap')
}

const secs = (t0) => Number(((Date.now() - t0) / 1000).toFixed(2))
