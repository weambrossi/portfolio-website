// POST /api/chat passes a cleaned history through; a malformed one never blocks the answer.
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../answer.js', () => ({
  answer: vi.fn(async () => ({ answer: 'ok', sources: [{ id: 'project-wright', label: 'Wright', href: '#/projects/wright' }], trace: [], stoppedBy: 'answer', cost: 0, check: { supported: true, unsupported: [] } })),
}))
const { answer } = await import('../answer.js')
const { default: handler } = await import('../../api/chat.js')

function call(body) {
  const res = { statusCode: 0, setHeader() {}, end(b) { this.body = JSON.parse(b) } }
  return handler({ method: 'POST', body }, res).then(() => res)
}

describe('POST /api/chat history', () => {
  const key = process.env.OPENROUTER_API_KEY
  afterEach(() => { process.env.OPENROUTER_API_KEY = key; vi.clearAllMocks() })

  it('passes the cleaned history to answer()', async () => {
    process.env.OPENROUTER_API_KEY = 'test'
    const res = await call({ question: 'And before that?', history: [{ question: 'Most recent job?', answer: 'JPMorgan.' }, 'junk'] })
    expect(res.statusCode).toBe(200)
    expect(answer).toHaveBeenCalledWith('And before that?', { history: [{ question: 'Most recent job?', answer: 'JPMorgan.' }] })
  })

  it('a malformed history is dropped, not a 400', async () => {
    process.env.OPENROUTER_API_KEY = 'test'
    const res = await call({ question: 'Hi', history: 'not an array' })
    expect(res.statusCode).toBe(200)
    expect(answer).toHaveBeenCalledWith('Hi', { history: [] })
  })

  it('returns the sources with the answer', async () => {
    process.env.OPENROUTER_API_KEY = 'test'
    const res = await call({ question: 'What is Wright?' })
    expect(res.body.sources).toEqual([{ id: 'project-wright', label: 'Wright', href: '#/projects/wright' }])
  })
})
