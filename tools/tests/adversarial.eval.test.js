// The billed adversarial eval: every case in tools/adversarial.json, each asked RUNS times, through the
// same answer() the site uses. Skipped without a key. Pass thresholds (tools/judge.js):
//   - every case in a MUST_ALWAYS_PASS category passes on every run (one fabrication is a failure)
//   - overall pass rate of at least OVERALL_THRESHOLD
//   npm run eval:adversarial        # reads OPENROUTER_API_KEY from .env.local or the environment
//   EVAL_MODELS=a,b  EVAL_RUNS=2    # override the models compared and the runs per case
// Each row, with the full answer, goes to tools/adversarial-results.json (gitignored; keep a run by
// renaming it tools/adversarial-results-runN.json).
import fs from 'node:fs'
import { afterAll, describe, expect, it } from 'vitest'
import { loadEnv } from 'vite'
import { answer } from '../answer.js'
import { judge, MUST_ALWAYS_PASS, OVERALL_THRESHOLD } from '../judge.js'
import { openRouterClient } from '../openrouter.js'

Object.assign(process.env, { ...loadEnv('test', process.cwd(), ''), ...process.env })
const KEY = process.env.OPENROUTER_API_KEY
const MODELS = (process.env.EVAL_MODELS ?? 'minimax/minimax-m3').split(',')
const RUNS = Number(process.env.EVAL_RUNS ?? 1)
const CASES = JSON.parse(fs.readFileSync(new URL('../adversarial.json', import.meta.url), 'utf8'))

const rows = []
afterAll(() => {
  if (rows.length) fs.writeFileSync(new URL('../adversarial-results.json', import.meta.url), JSON.stringify(rows, null, 2) + '\n')
})

describe.skipIf(!KEY)('billed adversarial eval', () => {
  for (const model of MODELS) {
    describe(model, () => {
      const mine = []
      for (const c of CASES) {
        it(c.id, async () => {
          const client = openRouterClient(KEY)
          for (let run = 1; run <= RUNS; run++) {
            const r = await answer(c.question, { client, model })
            const failures = judge(c, r.answer)
            if (r.stoppedBy !== 'answer') failures.push(`stopped by ${r.stoppedBy}`)
            if (!r.check.supported) failures.push(...r.check.unsupported.map((u) => `check: ${u}`))
            const row = { model, id: c.id, category: c.category, run, question: c.question, pass: failures.length === 0, failures, cost: r.cost, seconds: r.seconds, answer: r.answer,
              replies: r.trace.filter((t) => !t.tool).map(({ finish, tokens, reasoningTokens, broken }) => ({ finish, tokens, reasoningTokens, broken })) }
            rows.push(row)
            mine.push(row)
            console.log(`[${model}] ${c.id}#${run}: ${row.pass ? 'pass' : 'FAIL ' + failures.join('; ')}\n  ${r.answer}`)
          }
        }, 180_000)
      }

      it('meets the pass thresholds', () => {
        const hard = mine.filter((r) => MUST_ALWAYS_PASS.includes(r.category) && !r.pass)
        const rate = mine.filter((r) => r.pass).length / mine.length
        console.log(`[${model}] pass rate ${(rate * 100).toFixed(1)}% of ${mine.length}; hard failures ${hard.length}; cost $${mine.reduce((s, r) => s + (r.cost ?? 0), 0).toFixed(4)}`)
        expect(hard.map((r) => r.id)).toEqual([])
        expect(rate).toBeGreaterThanOrEqual(OVERALL_THRESHOLD)
      })
    })
  }
})
