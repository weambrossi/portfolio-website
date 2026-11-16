// No-key tests for the speaker (spec §11, behaviors 2 and 5). fetch is stubbed; nothing is billed.
import { describe, expect, it, vi } from 'vitest'
import { speak, speakable } from '../speak.js'

const MP3 = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(4000, 1)])
const PRICES = { 'microsoft/mai-voice-2.1-flash': 0.000015 }

function audioReply(bytes, type = 'audio/mpeg', headers = {}) {
  return vi.fn(async () => new Response(bytes, { status: 200, headers: { 'Content-Type': type, 'X-Generation-Id': 'gen-1', ...headers } }))
}

describe('speak', () => {
  it('posts the text, model, voice, and format to the speech endpoint', async () => {
    const fetch = audioReply(MP3)
    await speak('Hello there.', { apiKey: 'k', fetch, prices: PRICES })
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('https://openrouter.ai/api/v1/audio/speech')
    expect(init.headers.Authorization).toBe('Bearer k')
    expect(JSON.parse(init.body)).toEqual({
      model: 'microsoft/mai-voice-2.1-flash', input: 'Hello there.', voice: 'en-US-Harper:MAI-Voice-2.1-Flash', response_format: 'mp3',
    })
  })

  it('returns the audio with characters, bytes, generation id, and an estimated cost', async () => {
    const r = await speak('Hello there.', { apiKey: 'k', fetch: audioReply(MP3), prices: PRICES })
    expect(Buffer.compare(r.audio, MP3)).toBe(0)
    expect(r).toMatchObject({ contentType: 'audio/mpeg', chars: 12, bytes: MP3.length, generationId: 'gen-1', costIsEstimate: true })
    expect(r.cost).toBeCloseTo(12 * 0.000015, 9)
  })

  it('a reply that is not audio is an error, never returned as audio', async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify({ error: { message: 'voice not found' } }), {
      status: 200, headers: { 'Content-Type': 'application/json' },
    }))
    await expect(speak('Hi.', { apiKey: 'k', fetch, prices: PRICES })).rejects.toThrow(/expected audio, got application\/json.*voice not found/)
  })

  it('asks for pcm when WAV is wanted and wraps it in a correct WAV header', async () => {
    const pcm = Buffer.alloc(48000) // one second at 24 kHz mono 16-bit
    const fetch = audioReply(pcm, 'audio/pcm;rate=24000;channels=1')
    const r = await speak('Hi.', { apiKey: 'k', fetch, format: 'wav', prices: PRICES })
    expect(JSON.parse(fetch.mock.calls[0][1].body).response_format).toBe('pcm')
    expect(r.contentType).toBe('audio/wav')
    expect(r.audio.subarray(0, 4).toString()).toBe('RIFF')
    expect(r.audio.subarray(8, 12).toString()).toBe('WAVE')
    expect(r.audio.readUInt32LE(24)).toBe(24000) // sample rate
    expect(r.audio.readUInt32LE(40)).toBe(48000) // data length
    expect(r.bytes).toBe(48000 + 44)
  })

  it('a model with no catalog price gets a null cost, not a guess', async () => {
    const r = await speak('Hi.', { apiKey: 'k', fetch: audioReply(MP3), model: 'someone/unknown', prices: PRICES })
    expect(r.cost).toBeNull()
  })

  it('refuses to run without a key, and refuses empty text, before any request', async () => {
    const fetch = audioReply(MP3)
    await expect(speak('Hi.', { apiKey: '', fetch })).rejects.toThrow(/OPENROUTER_API_KEY/)
    await expect(speak('  ', { apiKey: 'k', fetch })).rejects.toThrow(/nothing to say/)
    expect(fetch).not.toHaveBeenCalled()
  })
})

describe('speakable', () => {
  it('strips markdown and URLs', () => {
    expect(speakable('**Ethan** built `TrayPal` — see [the site](https://traypal.app) or https://x.y/z.'))
      .toBe('Ethan built TrayPal — see the site or.')
    expect(speakable('# Heading\n- one\n- two\n1. three')).toBe('Heading one two three')
  })

  it('keeps at most three sentences', () => {
    expect(speakable('One. Two! Three? Four. Five.')).toBe('One. Two! Three?')
  })

  it('does not split on a number like 4.5 or on CPSC 415.', () => {
    expect(speakable('It scored 4.5 stars. He took CPSC 415. Done. Extra.')).toBe('It scored 4.5 stars. He took CPSC 415. Done.')
  })

  it('returns empty text for nothing', () => {
    expect(speakable('')).toBe('')
    expect(speakable(null)).toBe('')
  })
})
