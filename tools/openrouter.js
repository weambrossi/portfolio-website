// A minimal OpenRouter client over fetch. Same interface as the tests' FakeClient: async chat(body).
// The key is only ever sent in the Authorization header to openrouter.ai; it is never logged.

const URL = 'https://openrouter.ai/api/v1/chat/completions'

export function openRouterClient(apiKey, { fetch: fetchFn = globalThis.fetch, timeoutMs = 45_000 } = {}) {
  if (!apiKey) throw new Error('OPENROUTER_API_KEY is not set')
  return {
    async chat(body) {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), timeoutMs)
      try {
        const res = await fetchFn(URL, {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'X-Title': 'Portfolio chatbot' },
          body: JSON.stringify({ ...body, usage: { include: true } }), // usage.cost on every reply
          signal: controller.signal,
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok || data.error) {
          const msg = data.error?.message ?? `HTTP ${res.status}`
          throw Object.assign(new Error(`OpenRouter error: ${msg}`), { status: res.status })
        }
        return data
      } finally {
        clearTimeout(timer)
      }
    },
  }
}
