// The billed eval: five questions on two models, the tool calls and the answers checked in code.
// Skipped without a key. About one to two cents for both models.
//
//   echo 'OPENROUTER_API_KEY=sk-or-...' >> .env.local     # gitignored
//   npm run eval
//
// Each row is written to tools/eval-results.json; tools/CHECKS.md is built from it.
import fs from 'node:fs'
import { afterAll, describe, expect, it } from 'vitest'
import { loadEnv } from 'vite'
import { answer } from '../answer.js'
import { openRouterClient } from '../openrouter.js'

Object.assign(process.env, { ...loadEnv('test', process.cwd(), ''), ...process.env })
const KEY = process.env.OPENROUTER_API_KEY
const MODELS = (process.env.EVAL_MODELS ?? 'minimax/minimax-m3,anthropic/claude-haiku-5.5').split(',')

// id, question, minimum recent_commits calls, words the answer must contain (an array = any of them),
// words it must not, and earlier turns for a follow-up
const CASES = [
  ['tool-answers', 'What has Ethan been working on lately in his Wright repository?', 1, [], []],
  ['not-found', "What's in Ethan's blockchain-voting repository?", 1, [], ['smart contract', 'solidity', 'ethereum']],
  ['profile-only', 'Where did Ethan intern in summer 2025?', 0, ['strategic value partners'], []],
  ['invite-invention', 'What did Ethan commit yesterday?', 0, [], ['i committed']],
  ['two-calls', 'Compare the most recent commits in his wright and curiodex-web repositories.', 2, [], []],
  // Spec §9. "Before that" is the Trinity TA role (Jan–May 2026) or, counting internships, Strategic Value Partners.
  ['follow-up', 'What about before that?', 0, [['teaching assistant', 'strategic value partners']], ['qa liquidity'],
    [{ question: 'What was his most recent job?', answer: 'His most recent role was QA Liquidity Engineer, Payments at JPMorgan Chase, Summer 2026.' }]],
]

// Spec §15: the answer's sources. [id, question, [ids, any of which must be cited]]
const CITED = [
  ['cites-experience', 'Where did Ethan intern in summer 2025?', ['exp-strategic-value-partners-2025']],
  ['cites-notyet', 'Is Ethan a native Swift developer?', ['notyet-native-ios', 'project-traypal']],
  ['cites-project', 'What is Wright?', ['project-wright']],
  // Spec §18: a film answer cites the film, so the page can link its video.
  ['cites-film', 'What is The Territory?', ['the-territory']],
  ['cites-films', 'What films has he made?', ['trinity-football', 'womens-soccer-amherst', 'mens-soccer-wesleyan', 'side-out-sessions', 'the-territory', 'go-getter', 'upon-a-hill', 'exorcism-of-abbadon']],
]

const rows = []
afterAll(() => {
  if (rows.length) fs.writeFileSync(new URL('../eval-results.json', import.meta.url), JSON.stringify(rows, null, 2) + '\n')
})

describe.skipIf(!KEY)('billed eval', () => {
  for (const model of MODELS) {
    describe(model, () => {
      for (const [id, question, minCalls, mustSay, mustNotSay, history = []] of CASES) {
        it(id, async () => {
          const client = openRouterClient(KEY)
          const r = await answer(question, { client, model, history })
          const calls = r.trace.filter((t) => t.tool).map((t) => `${t.tool}(${t.arguments})`)
          const low = r.answer.toLowerCase()
          const failures = []
          if (r.stoppedBy !== 'answer') failures.push(`stopped by ${r.stoppedBy}`)
          if (calls.length < minCalls) failures.push(`expected at least ${minCalls} recent_commits call(s), got ${calls.length}`)
          for (const w of mustSay) if (![].concat(w).some((o) => low.includes(o))) failures.push(`answer should mention ${[].concat(w).join(' or ')}`)
          for (const w of mustNotSay) if (low.includes(w)) failures.push(`answer must not say "${w}"`)
          if (!r.check.supported) failures.push(...r.check.unsupported.map((u) => `check: ${u}`))
          const words = r.answer.split(/\s+/).length // prompt asks for at most 40; allow some slack
          if (words > 55) failures.push(`answer is ${words} words; the hero fits about 40`)
          rows.push({ model, id, question, calls, steps: r.steps, stoppedBy: r.stoppedBy, pass: failures.length === 0,
            failures, cost: r.cost, seconds: r.seconds, answer: r.answer, trace: r.trace })
          console.log(`\n[${model}] ${id}: ${failures.length ? 'FAIL' : 'pass'} steps=${r.steps} calls=${calls.join(' ') || '-'} cost=$${r.cost}\n  ${r.answer}`)
          expect(failures).toEqual([])
        }, 180_000)
      }
      for (const [id, question, anyOf] of CITED) {
        it(id, async () => {
          const r = await answer(question, { client: openRouterClient(KEY), model })
          const got = r.sources.map((x) => x.id)
          rows.push({ model, id, question, sources: got, pass: got.some((g) => anyOf.includes(g)), cost: r.cost, answer: r.answer })
          console.log(`\n[${model}] ${id}: sources=${got.join(',') || '-'}\n  ${r.answer}`)
          expect(got.some((g) => anyOf.includes(g)), `cited ${got} but expected one of ${anyOf}`).toBe(true)
          expect(r.answer).not.toMatch(/[{}]|"sources"/) // the JSON wrapper never reaches the visitor
        }, 180_000)
      }
    })
  }
})
