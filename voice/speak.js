// Text in, audio out, through OpenRouter's speech endpoint (spec §11).
//
//   node voice/speak.js "Hello from CPSC 415." --out voice/hello.mp3              # needs OPENROUTER_API_KEY
//   node voice/speak.js "Hello." --out voice/hello.wav                            # .wav asks for PCM
//   node voice/speak.js "Hello." --model elevenlabs/eleven-v4-turbo --voice george --out voice/hello-11.mp3
//   node voice/speak.js --bill gen-abc123                                          # the real bill, a minute later
//
// The reply is raw audio bytes, not JSON, so there is no usage object in it. The bill is in the
// generation record (X-Generation-Id), which appears about a minute later; until then the cost is
// estimated from the catalog price per character, and marked as an estimate.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const DEFAULT_MODEL = 'microsoft/mai-voice-2.1-flash' // priced per character; under a second per call
export const DEFAULT_VOICE = 'en-US-Harper:MAI-Voice-2.1-Flash' // voice ids carry the locale
const URL = 'https://openrouter.ai/api/v1/audio/speech'
const CATALOG = 'https://openrouter.ai/api/v1/models?output_modalities=speech'
const MAX_SENTENCES = 3

let catalogPrices = null

/** Catalog price per character, fetched once. Token-priced models get null: the record is the truth. */
async function pricesFromCatalog(fetch) {
  if (!catalogPrices) {
    const res = await fetch(CATALOG, { signal: AbortSignal.timeout(20_000) })
    const data = await res.json()
    catalogPrices = Object.fromEntries(data.data.map((m) => [m.id, Number(m.pricing?.prompt ?? 0)]))
  }
  return catalogPrices
}

export function estimate(prices, model, chars) {
  return model in prices ? Number((prices[model] * chars).toFixed(6)) : null
}

/** One speech call. Throws on a non-audio reply; never hands back an error body as audio. */
export async function speak(text, {
  apiKey = process.env.OPENROUTER_API_KEY, model = DEFAULT_MODEL, voice = DEFAULT_VOICE, format = 'mp3',
  fetch = globalThis.fetch, prices, timeoutMs = 60_000,
} = {}) {
  if (!apiKey) throw new Error('OPENROUTER_API_KEY is not set; nothing was billed.')
  if (!text?.trim()) throw new Error('nothing to say: the text is empty')
  const responseFormat = format === 'wav' ? 'pcm' : format // raw PCM has no header to be wrong; we write one
  const started = Date.now()
  const res = await fetch(URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'X-Title': 'Portfolio chatbot (voice)' },
    body: JSON.stringify({ model, input: text, voice, response_format: responseFormat }),
    signal: AbortSignal.timeout(timeoutMs),
  })
  const raw = Buffer.from(await res.arrayBuffer())
  const seconds = Number(((Date.now() - started) / 1000).toFixed(1))
  const ctype = res.headers.get('content-type') ?? ''
  if (!res.ok || !ctype.startsWith('audio/')) {
    throw Object.assign(new Error(`expected audio, got ${ctype || 'nothing'} (HTTP ${res.status}): ${raw.subarray(0, 300).toString()}`), { status: res.status })
  }
  let audio = raw
  let contentType = ctype.split(';')[0]
  if (responseFormat === 'pcm') {
    const rate = Number(ctype.match(/rate=(\d+)/)?.[1] ?? 24000)
    const channels = Number(ctype.match(/channels=(\d+)/)?.[1] ?? 1)
    audio = pcmToWav(raw, rate, channels)
    contentType = 'audio/wav'
  }
  const cost = estimate(prices ?? (await pricesFromCatalog(globalThis.fetch).catch(() => ({}))), model, text.length)
  return {
    audio, contentType, model, voice, chars: text.length, bytes: audio.length, seconds,
    generationId: res.headers.get('x-generation-id'), cost, costIsEstimate: true,
  }
}

/** 16-bit little-endian PCM → a WAV file with a correct 44-byte header. */
export function pcmToWav(pcm, rate, channels) {
  const h = Buffer.alloc(44)
  h.write('RIFF', 0)
  h.writeUInt32LE(36 + pcm.length, 4)
  h.write('WAVE', 8)
  h.write('fmt ', 12)
  h.writeUInt32LE(16, 16) // fmt chunk size
  h.writeUInt16LE(1, 20) // PCM
  h.writeUInt16LE(channels, 22)
  h.writeUInt32LE(rate, 24)
  h.writeUInt32LE(rate * channels * 2, 28) // byte rate
  h.writeUInt16LE(channels * 2, 32) // block align
  h.writeUInt16LE(16, 34) // bits per sample
  h.write('data', 36)
  h.writeUInt32LE(pcm.length, 40)
  return Buffer.concat([h, pcm])
}

/**
 * What is said aloud (behavior 5): no markdown, no URLs, at most three sentences. Enforced here,
 * in code, whatever the model was asked for. The page shows this same text.
 */
export function speakable(text) {
  const plain = String(text ?? '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // [label](url) → label
    .replace(/https?:\/\/\S+?(?=[.,;:!?]?(\s|$))/g, '') // bare URLs
    .replace(/^\s{0,3}#{1,6}\s*/gm, '') // headings
    .replace(/^\s*(?:[-*+•]|\d+[.)])\s+/gm, '') // list markers
    .replace(/[*_`~]+/g, '') // emphasis and code
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;:!?])/g, '$1')
    .trim()
  if (!plain) return ''
  const sentences = plain.split(/(?<=[.!?])\s+(?=["'(]?[A-Z0-9])/)
  return sentences.slice(0, MAX_SENTENCES).join(' ').trim()
}

/** The real bill for one speech call, once OpenRouter has written the generation record. */
export async function billedCost(generationId, { apiKey = process.env.OPENROUTER_API_KEY, fetch = globalThis.fetch } = {}) {
  const res = await fetch(`https://openrouter.ai/api/v1/generation?id=${encodeURIComponent(generationId)}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  })
  if (!res.ok) return null
  const data = await res.json().catch(() => ({}))
  return data.data?.total_cost ?? null
}

// ---- CLI ----
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const env = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.env.local')
  if (!process.env.OPENROUTER_API_KEY && fs.existsSync(env)) process.loadEnvFile(env)
  const a = { _: [] }
  const argv = process.argv.slice(2)
  for (let i = 0; i < argv.length; i++) argv[i].startsWith('--') ? (a[argv[i].slice(2)] = argv[++i]) : a._.push(argv[i])
  if (!process.env.OPENROUTER_API_KEY) { console.error('OPENROUTER_API_KEY is not set; nothing was billed.'); process.exit(1) }
  if (a.bill) {
    console.log(`${a.bill}: $${await billedCost(a.bill)}`)
  } else {
    const out = a.out ?? 'speech.mp3'
    const info = await speak(a._.join(' '), {
      model: a.model ?? process.env.TTS_MODEL ?? DEFAULT_MODEL,
      voice: a.voice ?? process.env.TTS_VOICE ?? DEFAULT_VOICE,
      format: path.extname(out).slice(1).toLowerCase() || 'mp3',
    })
    fs.writeFileSync(out, info.audio)
    console.log(`${out}  ${info.bytes} bytes  ${info.chars} chars  ${info.seconds}s  cost $${info.cost} (estimated)  `
      + `[${info.model} / ${info.voice}]  generation ${info.generationId}`)
  }
}
