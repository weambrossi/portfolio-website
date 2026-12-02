// No key, no network: the abuse guards. Rate limit, daily budget, same-origin, and a log line that
// never carries the question, the answer, or an address.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clientKey, createBudget, createLimiter, logLine, sameOrigin } from '../limits.js'

describe('rate limiter', () => {
  it('allows max requests per window, then refuses with a retry time', () => {
    let t = 0
    const l = createLimiter({ max: 3, windowMs: 60_000, now: () => t })
    expect([1, 2, 3].map(() => l.check('a').ok)).toEqual([true, true, true])
    const r = l.check('a')
    expect(r.ok).toBe(false)
    expect(r.retryAfter).toBe(60)
  })
  it('counts each visitor separately and forgets after the window', () => {
    let t = 0
    const l = createLimiter({ max: 1, windowMs: 1000, now: () => t })
    expect(l.check('a').ok).toBe(true)
    expect(l.check('b').ok).toBe(true)
    expect(l.check('a').ok).toBe(false)
    t = 1001
    expect(l.check('a').ok).toBe(true)
  })
  it('a refused request does not extend the block', () => {
    let t = 0
    const l = createLimiter({ max: 1, windowMs: 1000, now: () => t })
    l.check('a')
    t = 900
    l.check('a')
    t = 1001
    expect(l.check('a').ok).toBe(true)
  })
  it('bounds its memory: an attacker cycling keys cannot grow it without limit', () => {
    const l = createLimiter({ max: 1, windowMs: 60_000, maxKeys: 100 })
    for (let i = 0; i < 1000; i++) l.check(`k${i}`)
    expect(l.size()).toBeLessThanOrEqual(100)
  })
})

describe('daily budget', () => {
  it('refuses once the day\'s spend reaches the cap, and starts again the next UTC day', () => {
    let t = Date.parse('2026-12-05T12:00:00Z')
    const b = createBudget({ capUsd: 0.01, now: () => t })
    expect(b.allow()).toBe(true)
    b.add(0.006)
    b.add(0.005)
    expect(b.allow()).toBe(false)
    t = Date.parse('2026-12-06T00:00:01Z')
    expect(b.allow()).toBe(true)
    expect(b.spent()).toBe(0)
  })
  it('a cap of 0 or less turns the chatbot off', () => {
    expect(createBudget({ capUsd: 0 }).allow()).toBe(false)
  })
  it('ignores a missing or non-numeric cost', () => {
    const b = createBudget({ capUsd: 1 })
    b.add(undefined)
    b.add('x')
    expect(b.spent()).toBe(0)
  })
})

describe('same origin', () => {
  const req = (h) => ({ headers: h })
  it('allows a request with no Origin (curl, server to server) and the page\'s own origin', () => {
    expect(sameOrigin(req({ host: 'site.example' }))).toBe(true)
    expect(sameOrigin(req({ host: 'site.example', origin: 'https://site.example' }))).toBe(true)
  })
  it('refuses another origin, a malformed one, and "null"', () => {
    expect(sameOrigin(req({ host: 'site.example', origin: 'https://evil.example' }))).toBe(false)
    expect(sameOrigin(req({ host: 'site.example', origin: 'not a url' }))).toBe(false)
    expect(sameOrigin(req({ host: 'site.example', origin: 'null' }))).toBe(false)
  })
  it('allows listed origins', () => {
    expect(sameOrigin(req({ host: 'a.vercel.app', origin: 'https://www.ethan.dev' }), ['https://www.ethan.dev'])).toBe(true)
  })
})

describe('client key', () => {
  it('uses the first forwarded address, trimmed, and never an empty string', () => {
    expect(clientKey({ headers: { 'x-forwarded-for': ' 1.2.3.4 , 5.6.7.8' } })).toBe('1.2.3.4')
    expect(clientKey({ headers: {}, socket: { remoteAddress: '9.9.9.9' } })).toBe('9.9.9.9')
    expect(clientKey({ headers: {} })).toBe('unknown')
  })
})

describe('log line', () => {
  let spy
  beforeEach(() => { spy = vi.spyOn(console, 'log').mockImplementation(() => {}) })
  afterEach(() => spy.mockRestore())

  it('keeps only whitelisted fields: no question, answer, address, or history', () => {
    const line = logLine({ route: 'chat', status: 200, ms: 1234, cost: 0.0009, questionChars: 42,
      question: 'What is his phone number?', answer: 'x', ip: '1.2.3.4', history: [1], email: 'a@b.c', stoppedBy: 'answer' })
    const parsed = JSON.parse(line)
    expect(Object.keys(parsed).sort()).toEqual(['cost', 'ms', 'questionChars', 'route', 'status', 'stoppedBy'])
    expect(line).not.toMatch(/phone|1\.2\.3\.4|a@b\.c/)
  })
})
