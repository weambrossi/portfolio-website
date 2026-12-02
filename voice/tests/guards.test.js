// The voice route's guards: refused before any billed call, and the log never holds what was said.
import { Readable } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../tools/answer.js', () => ({
  answer: vi.fn(async () => ({ answer: 'He interned at JPMorgan Chase.', cost: 0.0012, check: { supported: true, unsupported: [] } })),
}))
vi.mock('../transcribe.js', async (orig) => ({
  ...(await orig()),
  transcribe: vi.fn(async () => ({ text: 'My private spoken question', model: 'm', audioSeconds: 3, cost: 0.00001, seconds: 0.5 })),
}))
vi.mock('../speak.js', async (orig) => ({
  ...(await orig()),
  speak: vi.fn(async (text) => ({ audio: Buffer.from('ID3fake'), contentType: 'audio/mpeg', chars: text.length, bytes: 7, cost: 0.002, seconds: 0.4 })),
}))

let handler, transcribe, logs
async function load(env = {}) {
  vi.resetModules()
  Object.assign(process.env, { OPENROUTER_API_KEY: 'test', VOICE_RATE_PER_MIN: '2', CHAT_DAILY_CAP_USD: '1' }, env)
  ;({ transcribe } = await import('../transcribe.js'))
  ;({ default: handler } = await import('../../api/voice.js'))
}
function call(headers = {}) {
  const req = Object.assign(Readable.from([Buffer.from('fake webm audio')]), {
    method: 'POST',
    headers: { 'content-type': 'audio/webm', host: 'site.example', 'x-forwarded-for': '3.3.3.3', ...headers },
  })
  const res = { statusCode: 0, headers: {}, setHeader(k, v) { this.headers[k] = v }, end(b) { this.body = JSON.parse(b) } }
  return handler(req, res).then(() => res)
}

beforeEach(() => { logs = []; vi.spyOn(console, 'log').mockImplementation((l) => logs.push(String(l))) })
afterEach(() => { vi.restoreAllMocks(); delete process.env.VOICE_RATE_PER_MIN })

describe('POST /api/voice guards', () => {
  it('429 after the per-minute limit, before the transcriber is called', async () => {
    await load()
    expect((await call()).statusCode).toBe(200)
    expect((await call()).statusCode).toBe(200)
    const res = await call()
    expect(res.statusCode).toBe(429)
    expect(res.headers['Retry-After']).toBeDefined()
    expect(transcribe).toHaveBeenCalledTimes(2)
  })
  it('403 from another origin, before the transcriber is called', async () => {
    await load()
    expect((await call({ origin: 'https://evil.example' })).statusCode).toBe(403)
    expect(transcribe).not.toHaveBeenCalled()
  })
  it('503 once the shared daily cap is spent', async () => {
    await load({ CHAT_DAILY_CAP_USD: '0.002', VOICE_RATE_PER_MIN: '10' })
    expect((await call()).statusCode).toBe(200) // spends about 0.0032
    expect((await call()).statusCode).toBe(503)
  })
  it('never logs what was heard or said, or the address', async () => {
    await load()
    await call()
    const all = logs.join('\n')
    expect(all).toContain('"route":"voice"')
    expect(all).not.toMatch(/private spoken|JPMorgan|3\.3\.3\.3/)
  })
})
