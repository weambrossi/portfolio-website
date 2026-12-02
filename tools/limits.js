// Abuse guards for the public routes (spec §14): a per-visitor rate limit, a daily spending cap, a
// same-origin check, and a log line that cannot carry personal data. All state is in memory, so it
// is per serverless instance: a best-effort first line. The hard cap is the credit limit on the
// site's own OpenRouter key (spec §14), and Vercel's firewall can add an edge rate limit.

export function createLimiter({ max, windowMs, now = Date.now, maxKeys = 5000 }) {
  const hits = new Map() // key -> timestamps of allowed requests inside the window
  return {
    check(key) {
      const t = now()
      const recent = (hits.get(key) ?? []).filter((h) => t - h < windowMs)
      if (recent.length >= max) {
        hits.set(key, recent) // a refused request is not recorded, so it does not extend the block
        return { ok: false, retryAfter: Math.max(1, Math.ceil((windowMs - (t - recent[0])) / 1000)) }
      }
      recent.push(t)
      hits.delete(key) // re-insert so the oldest-seen key is first in the Map
      hits.set(key, recent)
      while (hits.size > maxKeys) hits.delete(hits.keys().next().value) // bounded memory
      return { ok: true }
    },
    size: () => hits.size,
  }
}

export function createBudget({ capUsd, now = Date.now }) {
  let day = utcDay(now())
  let total = 0
  const roll = () => {
    const d = utcDay(now())
    if (d !== day) { day = d; total = 0 }
  }
  return {
    allow() { roll(); return capUsd > 0 && total < capUsd },
    add(cost) { roll(); if (typeof cost === 'number' && Number.isFinite(cost) && cost > 0) total += cost },
    spent() { roll(); return total },
  }
}
const utcDay = (ms) => new Date(ms).toISOString().slice(0, 10)

// Browsers send Origin on cross-origin POSTs. A missing Origin (curl, a server) is allowed: the
// rate limit and the cap are what protect the route from those. A page on another site is not.
export function sameOrigin(req, allowed = []) {
  const origin = req.headers?.origin
  if (!origin) return true
  if (allowed.includes(origin)) return true
  try {
    return new URL(origin).host === req.headers?.host
  } catch {
    return false
  }
}

// Vercel sets x-forwarded-for itself, so the first entry is the connecting client.
export function clientKey(req) {
  const fwd = String(req.headers?.['x-forwarded-for'] ?? '').split(',')[0].trim()
  return fwd || req.socket?.remoteAddress || 'unknown'
}

const LOGGED = ['route', 'status', 'ms', 'cost', 'questionChars', 'stoppedBy', 'reason']
// One JSON line per request. Only these fields can appear: never the question, the answer, the
// history, an address, or a header. Length of the question is enough to see abuse.
export function logLine(fields) {
  return JSON.stringify(Object.fromEntries(LOGGED.filter((k) => fields[k] !== undefined).map((k) => [k, fields[k]])))
}
export const log = (fields) => console.log(logLine(fields))

// The route's shared guards, configured from the environment (Vercel project settings).
const num = (v, d) => (Number.isFinite(Number(v)) && v !== undefined && v !== '' ? Number(v) : d)
const limiters = {
  chat: createLimiter({ max: num(process.env.CHAT_RATE_PER_MIN, 8), windowMs: 60_000 }),
  voice: createLimiter({ max: num(process.env.VOICE_RATE_PER_MIN, 4), windowMs: 60_000 }),
}
export const budget = createBudget({ capUsd: num(process.env.CHAT_DAILY_CAP_USD, 1) })
const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean)

// Returns null to go ahead, or { status, error, retryAfter? } to refuse before any billed call.
export function admit(req, route) {
  if (!sameOrigin(req, allowedOrigins)) return { status: 403, error: 'This route only answers the site itself.', reason: 'origin' }
  const r = limiters[route].check(clientKey(req))
  if (!r.ok) return { status: 429, error: 'Too many questions in a short time. Wait a minute and try again.', retryAfter: r.retryAfter, reason: 'rate' }
  if (!budget.allow()) return { status: 503, error: "The chatbot has reached today's limit and is resting. Please try again tomorrow, or email Ethan.", reason: 'cap' }
  return null
}
