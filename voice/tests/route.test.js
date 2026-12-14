// No-key tests for POST /api/voice (spec §13, behaviors 1, 2, 5, 7, 8, 9). The transcriber, the
// answer function, and the speaker are mocked; nothing is billed.
import { Readable } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeClient, answer as said } from '../../tools/tests/fakes.js'

vi.mock('../../tools/answer.js', () => ({
  answer: vi.fn(async () => ({ answer: '**Ethan** interned at JPMorgan Chase. He built TrayPal. He built Wright. He likes tests.', cost: 0.0012, check: { supported: true, unsupported: [] } })),
}))
vi.mock('../transcribe.js', async (orig) => ({
  ...(await orig()),
  transcribe: vi.fn(async () => ({ text: 'Where did Ethan Ambrossi intern?', model: 'openai/whisper-large-v3-turbo', audioSeconds: 3, cost: 0.00001, seconds: 0.5 })),
}))
vi.mock('../speak.js', async (orig) => ({
  ...(await orig()),
  speak: vi.fn(async (text) => ({ audio: Buffer.from('ID3fake'), contentType: 'audio/mpeg', chars: text.length, bytes: 7, cost: 0.002, costIsEstimate: true, seconds: 0.4, model: 'm', voice: 'v' })),
}))

process.env.VOICE_RATE_PER_MIN = '1000' // these tests are not about the rate limit (guards.test.js is)
const { answer } = await import('../../tools/answer.js')
const { transcribe } = await import('../transcribe.js')
const { speak } = await import('../speak.js')
const { default: handler, MAX_BYTES } = await import('../../api/voice.js')

function call({ method = 'POST', type = 'audio/webm', body = Buffer.from('fake webm audio'), length } = {}) {
  const req = Object.assign(Readable.from(body.length ? [body] : []), {
    method,
    headers: { 'content-type': type, ...(length !== undefined ? { 'content-length': String(length) } : {}) },
  })
  const res = { statusCode: 0, headers: {}, setHeader(k, v) { this.headers[k] = v }, end(b) { this.body = JSON.parse(b) } }
  return handler(req, res).then(() => res)
}

describe('POST /api/voice', () => {
  const key = process.env.OPENROUTER_API_KEY
  beforeEach(() => { process.env.OPENROUTER_API_KEY = 'test' })
  afterEach(() => { process.env.OPENROUTER_API_KEY = key; vi.clearAllMocks() })

  it('405 for anything but POST', async () => {
    expect((await call({ method: 'GET' })).statusCode).toBe(405)
  })

  it('415 for a type it does not map, before any model call', async () => {
    const res = await call({ type: 'application/json' })
    expect(res.statusCode).toBe(415)
    expect(res.body.error).toContain('audio/webm')
    expect(transcribe).not.toHaveBeenCalled()
  })

  it('413 over the cap, by header or by bytes read, before any model call', async () => {
    expect((await call({ length: MAX_BYTES + 1 })).statusCode).toBe(413)
    expect((await call({ body: Buffer.alloc(MAX_BYTES + 1) })).statusCode).toBe(413)
    expect(transcribe).not.toHaveBeenCalled()
  })

  it('400 for an empty body', async () => {
    expect((await call({ body: Buffer.alloc(0) })).statusCode).toBe(400)
  })

  it('500 without a key, and says so without calling anything', async () => {
    process.env.OPENROUTER_API_KEY = ''
    expect((await call()).statusCode).toBe(500)
    expect(transcribe).not.toHaveBeenCalled()
  })

  it('maps Safari\'s audio/mp4 to m4a and passes the bytes through', async () => {
    await call({ type: 'audio/mp4', body: Buffer.from('m4a bytes') })
    expect(transcribe).toHaveBeenCalledWith(Buffer.from('m4a bytes'), 'm4a', expect.any(Object))
  })

  it('hears, answers through the same answer(), speaks a speakable answer, and reports three costs', async () => {
    const res = await call({ type: 'audio/webm;codecs=opus' })
    expect(res.statusCode).toBe(200)
    expect(answer).toHaveBeenCalledWith('Where did Ethan Ambrossi intern?', { spoken: true, history: [] })
    const spokenText = 'Ethan interned at JPMorgan Chase. He built TrayPal. He built Wright.'
    expect(speak).toHaveBeenCalledWith(spokenText, expect.any(Object))
    expect(res.body).toMatchObject({
      transcript: 'Where did Ethan Ambrossi intern?',
      answer: spokenText,
      audio_b64: Buffer.from('ID3fake').toString('base64'),
      audio_type: 'audio/mpeg',
      tts_error: null,
      check: { supported: true, unsupported: [] },
    })
    expect(res.body.cost).toEqual({ stt: 0.00001, chat: 0.0012, tts: 0.002, total: 0.00321 })
  })

  // The page's request: a real multipart body, as the browser's FormData writes it.
  async function form(parts) {
    const fd = new FormData()
    for (const [k, v] of Object.entries(parts)) fd.append(k, v)
    const r = new Response(fd)
    return { type: r.headers.get('content-type'), body: Buffer.from(await r.arrayBuffer()) }
  }
  const bytes = Buffer.from([0, 255, 13, 10, 45, 45])
  const recording = new Blob([bytes], { type: 'audio/mp4' })
  const turns = [1, 2, 3, 4].map((n) => ({ question: `q${n}`, answer: `a${n}` }))

  it('a form carries the recording intact, and the last three turns reach answer()', async () => {
    const res = await call(await form({ audio: recording, history: JSON.stringify(turns) }))
    expect(res.statusCode).toBe(200)
    expect(transcribe).toHaveBeenCalledWith(bytes, 'm4a', expect.any(Object))
    expect(answer).toHaveBeenCalledWith('Where did Ethan Ambrossi intern?', { spoken: true, history: turns.slice(1) })
  })

  it('missing or bad history is dropped and the question is still answered', async () => {
    for (const extra of [{}, { history: 'not json' }, { history: '{"question":"x"}' }, { history: '[{"question":1}]' }]) {
      const res = await call(await form({ audio: recording, ...extra }))
      expect(res.statusCode).toBe(200)
      expect(answer).toHaveBeenLastCalledWith(expect.any(String), { spoken: true, history: [] })
    }
  })

  it('refuses a form with no recording, a broken form, or a non-audio file, before any model call', async () => {
    expect((await call(await form({ history: '[]' }))).statusCode).toBe(400)
    expect((await call({ type: 'multipart/form-data; boundary=x', body: Buffer.from('junk') })).statusCode).toBe(400)
    expect((await call(await form({ audio: new Blob(['hi'], { type: 'text/plain' }) }))).statusCode).toBe(415)
    expect(transcribe).not.toHaveBeenCalled()
  })

  it('an empty transcript is a failed transcript: no chat call, no speech call, a plain message', async () => {
    transcribe.mockResolvedValueOnce({ text: '', audioSeconds: 1, cost: 0.000003, seconds: 0.3 })
    const res = await call()
    expect(res.statusCode).toBe(200)
    expect(res.body.transcript).toBe('')
    expect(res.body.answer).toMatch(/didn't catch that/)
    expect(res.body.audio_b64).toBeNull()
    expect(answer).not.toHaveBeenCalled()
    expect(speak).not.toHaveBeenCalled()
  })

  it('a failed speech call still returns the transcript and the answer, with the error', async () => {
    speak.mockRejectedValueOnce(new Error('expected audio, got application/json: voice not found'))
    const res = await call()
    expect(res.statusCode).toBe(200)
    expect(res.body.answer).toContain('JPMorgan')
    expect(res.body.audio_b64).toBeNull()
    expect(res.body.tts_error).toContain('expected audio')
    expect(res.body.cost.tts).toBe(0)
  })

  it('a rejected recording is a 502 with the provider message, not a crash', async () => {
    transcribe.mockRejectedValueOnce(Object.assign(new Error('OpenRouter transcription error: invalid audio'), { status: 400 }))
    const res = await call()
    expect(res.statusCode).toBe(502)
    expect(res.body.error).toContain('invalid audio')
    expect(answer).not.toHaveBeenCalled()
  })

  it('a failed chat call is a 502 that still shows what was heard', async () => {
    answer.mockRejectedValueOnce(new Error('OpenRouter error: timeout'))
    const res = await call()
    expect(res.statusCode).toBe(502)
    expect(res.body.transcript).toBe('Where did Ethan Ambrossi intern?')
    expect(speak).not.toHaveBeenCalled()
  })
})

describe('answer({spoken: true})', async () => {
  const real = await vi.importActual('../../tools/answer.js')

  it('asks the model for an answer that will be read aloud', async () => {
    const fake = new FakeClient([said('Ethan interned at JPMorgan Chase.')])
    await real.answer('Where did he intern?', { client: fake, spoken: true })
    expect(fake.sent[0].messages[0].content).toMatch(/read aloud/)
  })

  it('the typed path is unchanged', async () => {
    const fake = new FakeClient([said('Ethan interned at JPMorgan Chase.')])
    await real.answer('Where did he intern?', { client: fake })
    expect(fake.sent[0].messages[0].content).not.toMatch(/read aloud/)
  })
})
