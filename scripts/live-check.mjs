// The four deployment checks (hosting.md) against a live URL, plus the route's refusals.
//   node scripts/live-check.mjs https://your-site.vercel.app
// It asks at most two real questions (about a cent) and then bursts requests that are refused
// before any model call. Exit 0 only if every check passes. Paste the output into CHECKS.md.
import { pathToFileURL } from 'node:url'

const PATTERNS = [
  ['key', /sk-or-[A-Za-z0-9_-]{8,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}/],
  ['provider', /openrouter\.ai/i],
  ['model', /minimax\/|anthropic\/claude|xiaomi\/|openai\/whisper/i],
  ['authorization', /Authorization["']?\s*:\s*["'`]?Bearer/i],
]

export function findLeaks(text) {
  return PATTERNS.filter(([, re]) => re.test(text)).map(([kind]) => ({ kind }))
}

async function main(base) {
  const results = []
  const check = (name, ok, detail = '') => {
    results.push(ok)
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `: ${detail}` : ''}`)
  }
  const post = (body, headers = {}) =>
    fetch(`${base}/api/chat`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) })

  // 1 and 3: the page source and every script it loads hold no key, provider URL, or model id.
  const html = await (await fetch(base)).text()
  const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => new URL(m[1], base).href)
  let leaks = findLeaks(html)
  for (const s of scripts) leaks = leaks.concat(findLeaks(await (await fetch(s)).text()))
  check('page source and scripts hold no key, provider, or model id', leaks.length === 0, leaks.map((l) => l.kind).join(', '))

  // 2: a question works, and the answer comes from our own route.
  const ok = await post({ question: 'Where does Ethan go to school?' })
  const data = await ok.json().catch(() => ({}))
  check('a question is answered by /api/chat', ok.status === 200 && /trinity/i.test(data.answer ?? ''), `${ok.status} ${(data.answer ?? data.error ?? '').slice(0, 80)}`)
  check('the reply carries no key or provider', findLeaks(JSON.stringify(data)).length === 0)
  check('sources are real entries (id, label)', Array.isArray(data.sources) && data.sources.every((s) => s.id && s.label))

  // Refusals, all before any model call.
  const long = await post({ question: 'x'.repeat(501) })
  check('a 501-character question is a 400', long.status === 400, String(long.status))
  const foreign = await post({ question: 'Hi' }, { origin: 'https://evil.example' })
  check('another origin is a 403', foreign.status === 403, String(foreign.status))
  const get = await fetch(`${base}/api/chat`)
  check('GET is a 405', get.status === 405, String(get.status))
  const burst = []
  for (let i = 0; i < 12; i++) burst.push((await post({ question: '' })).status) // empty question: 400 or 429, never billed
  check('a burst is rate limited (429 appears)', burst.includes(429), burst.join(' '))

  const failed = results.filter((r) => !r).length
  console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed')
  process.exit(failed ? 1 : 0)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const base = process.argv[2]?.replace(/\/$/, '')
  if (!base) { console.error('usage: node scripts/live-check.mjs https://your-site'); process.exit(2) }
  main(base).catch((e) => { console.error(e); process.exit(2) })
}
