// The billed voice eval (plan "Week 7", Proof): every clip transcribed once on each transcriber and
// checked in code against the text a person wrote first, plus one speech call per speech model.
// Skipped without a key, so `npm test` stays free. Writes voice/eval-results.json for CHECKS.md.
//
//   npm run voice:eval          # about $0.01
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'
import { loadEnv } from 'vite'
import { compare, DEFAULT_MAX_WER } from '../check.js'
import { speak } from '../speak.js'
import { transcribeFile } from '../transcribe.js'

Object.assign(process.env, { ...loadEnv('test', process.cwd(), ''), ...process.env })
const KEY = process.env.OPENROUTER_API_KEY
const HERE = path.dirname(fileURLToPath(import.meta.url))
const CLIPS = path.join(HERE, '..', 'clips')
const STT_MODELS = ['openai/whisper-large-v3-turbo', 'elevenlabs/scribe-v2']
const TTS = [['microsoft/mai-voice-2.1-flash', 'en-US-Harper:MAI-Voice-2.1-Flash'], ['elevenlabs/eleven-v4-turbo', 'george']]

// The course clips (spoken by a model) and mine (spoken by me), each with its person-written key.
const SETS = [path.join(CLIPS, 'course', 'expected.json'), path.join(CLIPS, 'expected.json')].filter((f) => fs.existsSync(f))
const ENTRIES = SETS.flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')).map((e) => ({ ...e, path: path.join(path.dirname(f), e.file) })))

const rows = []
afterAll(() => {
  if (rows.length) fs.writeFileSync(path.join(HERE, '..', 'eval-results.json'), JSON.stringify(rows, null, 2) + '\n')
})

describe.skipIf(!KEY)('billed voice eval', () => {
  for (const model of STT_MODELS) {
    describe(model, () => {
      for (const e of ENTRIES) {
        it(path.relative(CLIPS, e.path), async () => {
          const r = await transcribeFile(e.path, { model, language: e.language })
          const check = compare(e.text, r.text, e.must_contain, e.max_wer ?? DEFAULT_MAX_WER)
          rows.push({ kind: 'stt', clip: path.relative(CLIPS, e.path), ...r, check })
          console.log(`[${model}] ${path.relative(CLIPS, e.path)}: wer=${check.wer} missing=${JSON.stringify(check.missing)} `
            + `${r.audioSeconds}s audio $${r.cost} ${r.seconds}s\n    got: ${JSON.stringify(r.text)}`)
          expect(check.empty).toBe(false)
          expect(check, `${model} on ${e.file}`).toMatchObject({ ok: true })
        }, 60_000)
      }
    })
  }

  for (const [model, voice] of TTS) {
    it(`speech comes back as audio: ${model}`, async () => {
      const text = 'Ethan Ambrossi built TrayPal and Wright, and is taking CPSC 415 at Trinity College.'
      const r = await speak(text, { model, voice })
      rows.push({ kind: 'tts', model, voice, chars: r.chars, bytes: r.bytes, seconds: r.seconds, cost: r.cost, generationId: r.generationId })
      console.log(`[${model} / ${voice}] ${r.bytes} bytes ${r.chars} chars ${r.seconds}s $${r.cost} (estimated)`)
      expect(r.contentType.startsWith('audio/')).toBe(true)
      expect(r.bytes).toBeGreaterThan(2000) // a JSON error body is a few hundred bytes
    }, 60_000)
  }
})
