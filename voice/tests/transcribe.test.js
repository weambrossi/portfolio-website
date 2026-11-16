// No-key tests for the transcriber (spec §10, behavior 1). fetch is stubbed; nothing is billed.
import { describe, expect, it, vi } from 'vitest'
import { formatOf, transcribe } from '../transcribe.js'

const AUDIO = Buffer.from('RIFF....WAVEfmt fake audio')

function stub(status, body) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }))
}

describe('transcribe', () => {
  it('posts base64 audio as JSON to the transcription endpoint with the key in the header', async () => {
    const fetch = stub(200, { text: ' Hello. ', usage: { seconds: 5.5, cost: 0.0000183 } })
    await transcribe(AUDIO, 'wav', { apiKey: 'k-test', fetch })
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('https://openrouter.ai/api/v1/audio/transcriptions')
    expect(init.method).toBe('POST')
    expect(init.headers.Authorization).toBe('Bearer k-test')
    const body = JSON.parse(init.body)
    expect(body).toEqual({ model: 'openai/whisper-large-v3-turbo', input_audio: { data: AUDIO.toString('base64'), format: 'wav' } })
  })

  it('sends the language hint only when one is given, and honours the model', async () => {
    const fetch = stub(200, { text: 'hola' })
    await transcribe(AUDIO, 'wav', { apiKey: 'k', fetch, model: 'elevenlabs/scribe-v2', language: 'es' })
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({ model: 'elevenlabs/scribe-v2', language: 'es' })
  })

  it('returns the trimmed text, audio seconds, cost, and call seconds', async () => {
    const r = await transcribe(AUDIO, 'wav', { apiKey: 'k', fetch: stub(200, { text: ' Hello. ', usage: { seconds: 5.5, cost: 0.0000183 } }) })
    expect(r).toMatchObject({ text: 'Hello.', model: 'openai/whisper-large-v3-turbo', audioSeconds: 5.5, cost: 0.0000183 })
    expect(typeof r.seconds).toBe('number')
  })

  it('an empty transcript comes back as empty text, not an exception', async () => {
    const r = await transcribe(AUDIO, 'wav', { apiKey: 'k', fetch: stub(200, { usage: { seconds: 1 } }) })
    expect(r.text).toBe('')
    expect(r.cost).toBeNull()
  })

  it("a provider error throws with the provider's message and never the key", async () => {
    const fetch = stub(400, { error: { message: 'Unsupported audio format' } })
    const err = await transcribe(AUDIO, 'wav', { apiKey: 'sk-or-secret', fetch }).catch((e) => e)
    expect(err.message).toContain('Unsupported audio format')
    expect(err.message).not.toContain('sk-or-secret')
    expect(err.status).toBe(400)
  })

  it('refuses to run without a key, before any request', async () => {
    const fetch = stub(200, {})
    await expect(transcribe(AUDIO, 'wav', { apiKey: '', fetch })).rejects.toThrow(/OPENROUTER_API_KEY/)
    expect(fetch).not.toHaveBeenCalled()
  })
})

describe('formatOf', () => {
  it('maps file extensions and content types to the endpoint format', () => {
    expect(formatOf('clips/a.WAV')).toBe('wav')
    expect(formatOf('clips/a.m4a')).toBe('m4a')
    expect(formatOf('audio/webm;codecs=opus')).toBe('webm')
    expect(formatOf('audio/mp4')).toBe('m4a')
    expect(formatOf('audio/mpeg')).toBe('mp3')
  })
  it('returns null for anything else', () => {
    expect(formatOf('clips/a.txt')).toBeNull()
    expect(formatOf('application/json')).toBeNull()
    expect(formatOf('')).toBeNull()
  })
})
