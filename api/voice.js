// POST /api/voice  body = a form with `audio` and optional `history`, or the bare recording (spec §13).
// -> {transcript, answer, audio_b64, audio_type, cost: {stt, chat, tts, total}, seconds, check, tts_error}
//
// Hear, think, speak: three billed calls, all on the server. The browser never sees the key. The
// answer comes from the same answer() as the typed path (api/chat.js), so the profile grounding,
// the tool, the step cap, and the claim check all apply to what is said aloud.
import { answer } from '../tools/answer.js'
import { cleanHistory } from '../tools/history.js'
import { admit, budget, log } from '../tools/limits.js'
import { DEFAULT_MODEL as TTS_DEFAULT, DEFAULT_VOICE as TTS_VOICE_DEFAULT, speak, speakable } from '../voice/speak.js'
import { ACCEPTED_TYPES, DEFAULT_MODEL as STT_DEFAULT, formatOf, transcribe } from '../voice/transcribe.js'

export const MAX_BYTES = 4_000_000 // under Vercel's 4.5 MB request limit; ~4 minutes of webm/opus
// Models are env vars on Vercel, so a switch is not a code change (spec §10, §11).
const models = () => ({
  stt: process.env.STT_MODEL || STT_DEFAULT,
  tts: process.env.TTS_MODEL || TTS_DEFAULT,
  voice: process.env.TTS_VOICE || TTS_VOICE_DEFAULT,
})
const DIDNT_CATCH = "I didn't catch that. Try again, or type your question."

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' })
  const refused = admit(req, 'voice') // origin, rate limit, daily cap: before the body is read or anything billed
  if (refused) {
    if (refused.retryAfter) res.setHeader('Retry-After', String(refused.retryAfter))
    log({ route: 'voice', status: refused.status, reason: refused.reason })
    return send(res, refused.status, { error: refused.error })
  }

  const type = String(req.headers['content-type'] ?? '')
  const isForm = /^multipart\/form-data\b/i.test(type)
  let format = isForm ? null : formatOf(type)
  if (!isForm && !format) return send(res, 415, unsupported(type))
  if (Number(req.headers['content-length'] ?? 0) > MAX_BYTES) return send(res, 413, tooBig())

  let audio = await readBody(req)
  if (audio === null) return send(res, 413, tooBig())
  let history = []
  if (isForm) {
    const form = await readForm(audio, type)
    if (!form) return send(res, 400, { error: 'The recording could not be read.' })
    format = formatOf(form.type)
    if (!format) return send(res, 415, unsupported(form.type))
    ;({ audio, history } = form)
  }
  if (!audio.length) return send(res, 400, { error: 'The recording is empty.' })
  if (!process.env.OPENROUTER_API_KEY) {
    console.error('[voice] OPENROUTER_API_KEY is not set')
    return send(res, 500, { error: 'The voice chatbot is not configured yet.' })
  }

  const m = models()
  const t0 = Date.now()
  let heard
  try {
    heard = await transcribe(audio, format, { model: m.stt })
  } catch (e) {
    console.error('[voice] transcription', e.message)
    return send(res, 502, { error: `I couldn't transcribe that recording. ${e.message}` })
  }
  const transcript = heard.text.trim()
  if (!transcript) { // behavior 1: a failed transcript, said plainly, nothing else billed
    return send(res, 200, {
      transcript: '', answer: DIDNT_CATCH, audio_b64: null, audio_type: null, tts_error: null, check: null,
      cost: costs(heard.cost, 0, 0), seconds: { stt: secs(t0) },
    })
  }

  const t1 = Date.now()
  let reply
  try {
    reply = await answer(transcript, { spoken: true, history })
  } catch (e) {
    console.error('[voice] chat', e.message)
    return send(res, 502, { transcript, error: "I heard you, but couldn't reach the model just now. Try again in a moment." })
  }
  const text = speakable(reply.answer) // behavior 5, in code: the text shown is the text spoken

  const t2 = Date.now()
  let spoken = null
  let ttsError = null
  try {
    spoken = await speak(text, { model: m.tts, voice: m.voice })
  } catch (e) { // behavior 2: the visitor can still read what they could not hear
    ttsError = e.message.slice(0, 300)
    console.error('[voice] speech', ttsError)
  }

  const cost = costs(heard.cost, reply.cost, spoken?.cost ?? 0)
  // One line per turn in the server log: costs and times only. What was heard and said is not logged.
  budget.add(cost.total)
  log({ route: 'voice', status: 200, ms: Date.now() - t0, cost: cost.total, questionChars: transcript.length })
  if (ttsError) console.error('[voice] speech failed')
  return send(res, 200, {
    transcript,
    answer: text,
    sources: reply.sources ?? [],
    audio_b64: spoken ? spoken.audio.toString('base64') : null,
    audio_type: spoken?.contentType ?? null,
    tts_error: ttsError,
    check: reply.check ?? null,
    cost,
    seconds: { stt: secs(t0, t1), chat: secs(t1, t2), tts: secs(t2) },
    models: { stt: m.stt, chat: reply.model ?? null, tts: `${m.tts} / ${m.voice}` },
  })
}

function costs(stt, chat, tts) {
  const total = [stt, chat, tts].reduce((s, c) => s + (c ?? 0), 0)
  return { stt: stt ?? null, chat: chat ?? null, tts: tts ?? null, total: Number(total.toFixed(6)) }
}

function secs(from, to = Date.now()) {
  return Number(((to - from) / 1000).toFixed(1))
}

function tooBig() {
  return { error: `The recording is too long (over ${MAX_BYTES / 1_000_000} MB). Keep questions under a minute.` }
}

function unsupported(type) {
  return { error: `unsupported audio type "${type.split(';')[0]}"; send one of ${ACCEPTED_TYPES.join(', ')}` }
}

/** The form's recording and recent turns, or null if there is no readable recording. Bad history is dropped (spec §9). */
async function readForm(body, contentType) {
  try {
    const form = await new Response(body, { headers: { 'Content-Type': contentType } }).formData()
    const file = form.get('audio')
    if (!file || typeof file === 'string') return null
    return { audio: Buffer.from(await file.arrayBuffer()), type: file.type, history: parseHistory(form.get('history')) }
  } catch {
    return null
  }
}

function parseHistory(text) {
  try {
    return cleanHistory(JSON.parse(text))
  } catch {
    return []
  }
}

/** The raw body, or null once it passes the cap. Vercel may already have buffered it. */
async function readBody(req) {
  if (Buffer.isBuffer(req.body)) return req.body.length > MAX_BYTES ? null : req.body
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BYTES) return null
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

function send(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(data))
}
