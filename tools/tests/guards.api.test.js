// The guards as the route applies them: refused before any model call, and nothing personal logged.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../answer.js', () => ({
  answer: vi.fn(async () => ({ answer: 'ok', trace: [], stoppedBy: 'answer', cost: 0.004, check: { supported: true, unsupported: [] } })),
}))

let handler, answer, logs
async function load(env = {}) {
  vi.resetModules()
  Object.assign(process.env, { OPENROUTER_API_KEY: 'test', CHAT_RATE_PER_MIN: '3', CHAT_DAILY_CAP_USD: '1' }, env)
  ;({ answer } = await import('../answer.js'))
  ;({ default: handler } = await import('../../api/chat.js'))
}
function call(body, headers = {}, method = 'POST') {
  const res = { statusCode: 0, headers: {}, setHeader(k, v) { this.headers[k] = v }, end(b) { this.body = JSON.parse(b) } }
  return handler({ method, body, headers: { host: 'site.example', 'x-forwarded-for': '1.1.1.1', ...headers } }, res).then(() => res)
}

beforeEach(() => { logs = []; vi.spyOn(console, 'log').mockImplementation((l) => logs.push(String(l))) })
afterEach(() => { vi.restoreAllMocks(); delete process.env.CHAT_RATE_PER_MIN; delete process.env.CHAT_DAILY_CAP_USD })

describe('POST /api/chat guards', () => {
  it('answers the first requests, then 429 with Retry-After, before any model call', async () => {
    await load()
    for (let i = 0; i < 3; i++) expect((await call({ question: 'Hi' })).statusCode).toBe(200)
    const res = await call({ question: 'Hi' })
    expect(res.statusCode).toBe(429)
    expect(res.headers['Retry-After']).toBeDefined()
    expect(answer).toHaveBeenCalledTimes(3)
  })
  it('limits per visitor, not for everyone at once', async () => {
    await load({ CHAT_RATE_PER_MIN: '1' })
    expect((await call({ question: 'Hi' })).statusCode).toBe(200)
    expect((await call({ question: 'Hi' })).statusCode).toBe(429)
    expect((await call({ question: 'Hi' }, { 'x-forwarded-for': '2.2.2.2' })).statusCode).toBe(200)
  })
  it('403 for a request from another origin, no model call', async () => {
    await load()
    const res = await call({ question: 'Hi' }, { origin: 'https://evil.example' })
    expect(res.statusCode).toBe(403)
    expect(answer).not.toHaveBeenCalled()
  })
  it('stops at the daily cap with a plain message', async () => {
    await load({ CHAT_DAILY_CAP_USD: '0.005' })
    expect((await call({ question: 'Hi' })).statusCode).toBe(200) // spends 0.004
    expect((await call({ question: 'Hi again' })).statusCode).toBe(200) // spends 0.004 more
    const res = await call({ question: 'And again' })
    expect(res.statusCode).toBe(503)
    expect(res.body.error).toMatch(/resting|later|limit/i)
    expect(answer).toHaveBeenCalledTimes(2)
  })
  it('rejects an over-long question and a non-string question before the model', async () => {
    await load()
    expect((await call({ question: 'x'.repeat(501) })).statusCode).toBe(400)
    expect((await call({ question: { $ne: 1 } })).statusCode).toBe(400)
    expect(answer).not.toHaveBeenCalled()
  })
  it('logs the route, status, time, and cost, and never the question, the answer, or the address', async () => {
    await load()
    await call({ question: 'My secret question about Ethan' })
    const all = logs.join('\n')
    expect(all).toContain('"route":"chat"')
    expect(all).toContain('"status":200')
    expect(all).not.toMatch(/secret question|1\.1\.1\.1|"ok"/)
  })
})
