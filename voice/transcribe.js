// Audio in, text out, through OpenRouter's transcription endpoint (spec §10).
//
//   node voice/transcribe.js voice/clips/course/clip-01.wav                        # needs OPENROUTER_API_KEY
//   node voice/transcribe.js voice/clips/course/clip-01.wav --expect "what was said"
//   node voice/transcribe.js --set voice/clips/expected.json                        # writes voice/transcripts.json
//   node voice/transcribe.js --set voice/clips/expected.json --model elevenlabs/scribe-v2 --out voice/transcripts-scribe.json
//
// The audio travels as base64 in JSON, the way images did in Week 5. The reply is JSON: the text,
// plus usage with the audio's length in seconds and the cost. The key goes only in the header.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compare, DEFAULT_MAX_WER } from './check.js'

export const DEFAULT_MODEL = 'openai/whisper-large-v3-turbo' // priced per second of audio
const URL = 'https://openrouter.ai/api/v1/audio/transcriptions'

// Extension or content type → the endpoint's `format`. Safari records audio/mp4 (an .m4a).
const EXTENSIONS = { '.wav': 'wav', '.mp3': 'mp3', '.m4a': 'm4a', '.webm': 'webm', '.ogg': 'ogg', '.flac': 'flac', '.aac': 'aac' }
const MIME = {
  'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav', 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3',
  'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/m4a': 'm4a', 'audio/webm': 'webm', 'audio/ogg': 'ogg',
  'audio/flac': 'flac', 'audio/aac': 'aac',
}
export const ACCEPTED_TYPES = Object.keys(MIME)

/** A file name or a Content-Type → the endpoint's format, or null when we don't accept it. */
export function formatOf(nameOrType) {
  const s = String(nameOrType ?? '').toLowerCase().trim()
  if (s.includes('/') && !s.includes('.')) return MIME[s.split(';')[0].trim()] ?? null
  return EXTENSIONS[path.extname(s)] ?? null
}

/** One transcription call. Returns the text and what CHECKS.md records. Empty text is '', not an error. */
export async function transcribe(audio, format, {
  apiKey = process.env.OPENROUTER_API_KEY, model = DEFAULT_MODEL, language, fetch = globalThis.fetch, timeoutMs = 60_000,
} = {}) {
  if (!apiKey) throw new Error('OPENROUTER_API_KEY is not set; nothing was billed.')
  const started = Date.now()
  const body = { model, input_audio: { data: Buffer.from(audio).toString('base64'), format } }
  if (language) body.language = language
  const res = await fetch(URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'X-Title': 'Portfolio chatbot (voice)' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.error) {
    const msg = data.error?.message ?? `HTTP ${res.status}`
    throw Object.assign(new Error(`OpenRouter transcription error: ${String(msg).slice(0, 300)}`), { status: res.status })
  }
  return {
    text: (data.text ?? '').trim(),
    model,
    audioSeconds: data.usage?.seconds ?? null,
    cost: data.usage?.cost ?? null,
    seconds: Number(((Date.now() - started) / 1000).toFixed(1)),
  }
}

export async function transcribeFile(file, opts = {}) {
  const format = formatOf(file)
  if (!format) throw new Error(`${file}: unknown audio format; one of ${Object.keys(EXTENSIONS).join(', ')}`)
  return transcribe(fs.readFileSync(file), format, opts)
}

/** Every clip in expected.json: transcribe once, check in code, print one line each. */
export async function transcribeSet(expectedPath, opts = {}) {
  const dir = path.dirname(expectedPath)
  const results = []
  for (const entry of JSON.parse(fs.readFileSync(expectedPath, 'utf8'))) {
    const r = await transcribeFile(path.join(dir, entry.file), { ...opts, language: opts.language ?? entry.language })
    const check = compare(entry.text, r.text, entry.must_contain, entry.max_wer ?? DEFAULT_MAX_WER)
    results.push({ file: entry.file, ...r, check })
    console.log(`${entry.file}: ${check.ok ? 'ok' : 'FAIL'}  wer=${check.wer}  missing=${JSON.stringify(check.missing)}  `
      + `${r.audioSeconds}s audio  $${r.cost}  ${r.seconds}s\n    got: ${JSON.stringify(r.text)}`)
  }
  return results
}

// ---- CLI ----
function loadEnv() {
  const env = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.env.local')
  if (!process.env.OPENROUTER_API_KEY && fs.existsSync(env)) process.loadEnvFile(env)
}

function args(argv) {
  const out = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) out[argv[i].slice(2)] = argv[++i]
    else out._.push(argv[i])
  }
  return out
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  loadEnv()
  const a = args(process.argv.slice(2))
  if (!process.env.OPENROUTER_API_KEY) { console.error('OPENROUTER_API_KEY is not set; nothing was billed.'); process.exit(1) }
  const opts = { model: a.model ?? process.env.STT_MODEL ?? DEFAULT_MODEL, language: a.language }
  if (a.set) {
    const results = await transcribeSet(a.set, opts)
    const out = a.out ?? path.join(path.dirname(fileURLToPath(import.meta.url)), 'transcripts.json')
    fs.writeFileSync(out, JSON.stringify(results, null, 2) + '\n')
    const total = results.reduce((s, r) => s + (r.cost ?? 0), 0)
    console.log(`${results.length} clips on ${opts.model}, $${total.toFixed(6)} total, written to ${out}`)
  } else if (a._[0]) {
    const r = await transcribeFile(a._[0], opts)
    console.log(`${r.text}\n[${r.model}  ${r.audioSeconds}s audio  $${r.cost}  ${r.seconds}s]`)
    if (a.expect) console.log('check:', compare(a.expect, r.text))
  } else {
    console.error('usage: node voice/transcribe.js <clip> [--expect text] | --set expected.json [--model m] [--out f]')
    process.exit(2)
  }
}
