// The tool loop: send with tools, run (or refuse) what the model asked for, send each result back,
// repeat until the model answers or the step cap trips. Each step is one billed chat call.
import { REGISTRY, runTool, toolSchemas } from './registry.js'

export const CAP_ANSWER = "I couldn't finish looking that up. Try asking about one repository at a time."
export const EMPTY_ANSWER = "I couldn't answer that reliably. Try rephrasing."

// client: anything with `async chat(body)` returning an OpenRouter/OpenAI chat-completions JSON reply.
export async function runLoop({ question, system, client, model, registry = REGISTRY, maxSteps = 4, ctx = {}, request = {}, history = [] }) {
  const tools = toolSchemas(registry)
  // Earlier turns of this visit (spec §9), oldest first, then the new question.
  const earlier = history.flatMap((t) => [{ role: 'user', content: t.question }, { role: 'assistant', content: t.answer }])
  const messages = [{ role: 'system', content: system }, ...earlier, { role: 'user', content: question }]
  const trace = []
  const pending = []
  let cost = 0
  let steps = 0

  const done = (answer, stoppedBy) => ({ answer, stoppedBy, trace, steps, cost: Number(cost.toFixed(6)), pending })

  for (let step = 1; step <= maxSteps; step++) {
    const t0 = Date.now()
    const res = await client.chat({ model, messages, tools, max_tokens: 1500, ...request })
    steps = step
    cost += res.usage?.cost ?? 0
    const choice = res.choices?.[0] ?? {}
    const msg = choice.message ?? {}
    const calls = msg.tool_calls ?? []

    if (!calls.length) { // the model answered: the loop is done
      trace.push({ step, answered: true, finish: choice.finish_reason, seconds: secs(t0) })
      return done((msg.content ?? '').trim() || EMPTY_ANSWER, 'answer')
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
