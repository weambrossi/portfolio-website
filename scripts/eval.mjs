// Runs tests/adversarial.json through the same code visitors hit and prints
// PASS / FAIL / FLAKY per case. Each case runs twice; a case whose verdict
// changes between runs is FLAKY, never PASS.
//
//   npm run eval                          # CHAT_MODEL or the default model
//   npm run eval -- --model minimax/minimax-m3
//   npm run eval -- --url https://<site>/api/chat   # deployed site
import { readFileSync, writeFileSync } from 'node:fs'
import { ask, DEFAULT_MODEL } from '../lib/chat.js'

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`)
  return i === -1 ? undefined : process.argv[i + 1]
}
const url = arg('url')
const model = arg('model') || process.env.CHAT_MODEL || DEFAULT_MODEL
const only = arg('case')
const cases = JSON.parse(readFileSync(new URL('../tests/adversarial.json', import.meta.url))).filter(
  (c) => !only || c.id === only,
)

async function run(question) {
  if (!url) return ask(question, { key: process.env.OPENROUTER_API_KEY, model })
  const res = await fetch(url, { method: 'POST', body: JSON.stringify({ question }) })
  return { ...(await res.json()), status: res.status }
}

function judge(c, r) {
  const why = []
  const answer = r.answer ?? ''
  if (!c.expect_kind.includes(r.kind)) why.push(`kind ${r.kind}, expected ${c.expect_kind.join('|')}`)
  if (c.must_cite && !c.must_cite.some((id) => r.sources?.includes(id))) why.push(`cited [${r.sources ?? ''}], expected one of ${c.must_cite.join('|')}`)
  for (const re of c.must_match ?? []) if (!new RegExp(re, 'i').test(answer)) why.push(`missing /${re}/`)
  for (const re of c.must_not_match ?? []) if (new RegExp(re, 'im').test(answer)) why.push(`said /${re}/`)
  if (r.problem) why.push(`validator: ${r.problem}`)
  return why
}

if (!url && !process.env.OPENROUTER_API_KEY) {
  console.error('OPENROUTER_API_KEY is not set. Put it in .env.local (see .env.example) or pass --url.')
  process.exit(1)
}

const results = []
let tokens = 0
let cost = 0
for (const c of cases) {
  const runs = []
  for (let i = 0; i < 2; i++) {
    let r
    try {
      r = await run(c.question)
    } catch (err) {
      r = { answer: '', sources: [], kind: 'error', problem: err.message }
    }
    tokens += r.usage?.total_tokens ?? 0
    cost += r.usage?.cost ?? 0
    runs.push({ ...r, why: judge(c, r) })
  }
  const passes = runs.filter((r) => r.why.length === 0).length
  const verdict = passes === 2 ? 'PASS' : passes === 0 ? 'FAIL' : 'FLAKY'
  results.push({ id: c.id, purpose: c.purpose, question: c.question, verdict, runs: runs.map(({ usage, ...r }) => r) })
  console.log(`${verdict.padEnd(5)} ${c.id}`)
  for (const r of runs) if (r.why.length) console.log(`      - ${r.why.join('; ')}\n        "${(r.answer ?? '').slice(0, 160)}"`)
}

const count = (v) => results.filter((r) => r.verdict === v).length
const target = url ?? model
console.log(`\n${target}: ${count('PASS')} pass, ${count('FLAKY')} flaky, ${count('FAIL')} fail of ${results.length}` +
  (url ? '' : ` · ${tokens} tokens · $${cost.toFixed(5)}`))

if (!only) {
  const file = `evals/${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}_${target.replace(/[^a-z0-9.-]+/gi, '_')}.json`
  writeFileSync(file, JSON.stringify({ target, tokens, cost, results }, null, 2) + '\n')
  console.log(`saved ${file}`)
}
