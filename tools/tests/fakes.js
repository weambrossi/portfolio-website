// A scripted model and a stubbed fetch, so the no-key tests never touch OpenRouter or GitHub.
// Each test scripts exactly what the "model" does and checks what our program did about it.

// One reply in which the model asks for a tool. `args` is the JSON *string* the model wrote.
export function toolCall(name, args, id = 'call_1', content = '') {
  return reply({ content, tool_calls: [{ id, type: 'function', function: { name, arguments: args } }] }, 'tool_calls')
}

// One reply in which the model asks for several tools at once.
export function toolCalls(calls) {
  return reply({
    content: '',
    tool_calls: calls.map(([name, args, id]) => ({ id, type: 'function', function: { name, arguments: args } })),
  }, 'tool_calls')
}

// One reply in which the model answers.
export function answer(text) {
  return reply({ content: text, tool_calls: undefined }, 'stop')
}

// One reply that stopped early: by default because the token budget ran out.
export function cutOff(text, finish = 'length') {
  return reply({ content: text, tool_calls: undefined }, finish)
}

function reply(message, finish_reason) {
  return { choices: [{ message: { role: 'assistant', ...message }, finish_reason }], usage: { cost: 0.0001 } }
}

export class FakeClient {
  constructor(replies) {
    this.replies = [...replies]
    this.sent = [] // every request body the loop sent, deep-copied (the loop mutates its list)
  }

  async chat(body) {
    this.sent.push(structuredClone(body))
    if (!this.replies.length) throw new Error('the loop asked the model again after the script ran out')
    return this.replies.shift()
  }
}

// fetch stub: `routes` maps a URL substring to a response spec or a function returning one.
export function stubFetch(routes) {
  const calls = []
  const fn = async (url, init = {}) => {
    calls.push({ url, init })
    const key = Object.keys(routes).find((k) => url.includes(k))
    if (!key) throw new Error(`unexpected fetch ${url}`)
    let spec = routes[key]
    if (typeof spec === 'function') spec = await spec(url, init)
    const { status = 200, body = null, headers = {} } = spec
    return {
      ok: status >= 200 && status < 300,
      status,
      headers: { get: (h) => headers[h.toLowerCase()] ?? null },
      json: async () => body,
    }
  }
  fn.calls = calls
  return fn
}
