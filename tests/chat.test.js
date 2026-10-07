// The handler's contract and failure paths, with OpenRouter stubbed out.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from '../api/chat.js'
import { FALLBACK } from '../lib/validate.js'

const post = (body) =>
  POST(new Request('http://x/api/chat', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }))

const modelReplies = (content, extra = {}) =>
  vi.fn(async () => Response.json({ model: 'm', choices: [{ message: { content }, finish_reason: 'stop' }], ...extra }))

beforeEach(() => {
  vi.stubEnv('OPENROUTER_API_KEY', 'test-key')
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('POST /api/chat', () => {
  it('returns a checked answer and sends the key only to OpenRouter', async () => {
    const fetch = modelReplies('{"answer":"JPMorgan Chase.","sources":["exp-jpmc-2026"],"kind":"profile"}')
    vi.stubGlobal('fetch', fetch)
    const res = await post({ question: 'Where does Ethan work?' })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toEqual({ answer: 'JPMorgan Chase.', sources: ['exp-jpmc-2026'], kind: 'profile' })
    expect(JSON.stringify(body)).not.toContain('test-key')
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions')
    expect(init.headers.Authorization).toBe('Bearer test-key')
    expect(JSON.parse(init.body).model).toBe('minimax/minimax-m3')
  })

  it('uses CHAT_MODEL when set', async () => {
    vi.stubEnv('CHAT_MODEL', 'xiaomi/mimo-v2.6-flash')
    const fetch = modelReplies('{"answer":"x","sources":[],"kind":"declined"}')
    vi.stubGlobal('fetch', fetch)
    await post({ question: 'q' })
    expect(JSON.parse(fetch.mock.calls[0][1].body).model).toBe('xiaomi/mimo-v2.6-flash')
  })

  it('rejects empty, overlong, and non-JSON questions before calling the model', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    expect((await post({ question: '   ' })).status).toBe(400)
    expect((await post({ question: 'x'.repeat(501) })).status).toBe(400)
    expect((await post({})).status).toBe(400)
    expect((await post('not json')).status).toBe(400)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('returns 500 without leaking details when the key is missing', async () => {
    vi.stubEnv('OPENROUTER_API_KEY', '')
    const res = await post({ question: 'q' })
    expect(res.status).toBe(500)
    expect((await res.json()).error).not.toMatch(/OPENROUTER/)
  })

  it('returns 502 when OpenRouter errors or times out', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('rate limited', { status: 429 })))
    expect((await post({ question: 'q' })).status).toBe(502)
    vi.stubGlobal('fetch', vi.fn(async () => { throw new DOMException('timed out', 'TimeoutError') }))
    expect((await post({ question: 'q' })).status).toBe(502)
  })

  it('falls back when the model returns no content', async () => {
    vi.stubGlobal('fetch', modelReplies(null))
    expect(await (await post({ question: 'q' })).json()).toEqual({ answer: FALLBACK, sources: [], kind: 'declined' })
  })

  it('downgrades an uncited claim from the model', async () => {
    vi.stubGlobal('fetch', modelReplies('{"answer":"He knows Rust.","sources":["skill-rust"],"kind":"profile"}'))
    expect((await (await post({ question: 'Rust?' })).json()).kind).toBe('declined')
  })
})
