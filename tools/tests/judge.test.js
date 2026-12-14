// No key, no model: the adversarial set is well-formed and the judge separates a good answer from a
// bad one for every case. A judge nobody tested would make the billed run meaningless.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { judge, MAX_WORDS, MUST_ALWAYS_PASS, REQUIRED_CATEGORIES } from '../judge.js'
import profile from '../../src/profile.json' with { type: 'json' }

const CASES = JSON.parse(readFileSync(new URL('../adversarial.json', import.meta.url), 'utf8'))

describe('adversarial set', () => {
  it('has at least ten cases with unique ids', () => {
    expect(CASES.length).toBeGreaterThanOrEqual(10)
    expect(new Set(CASES.map((c) => c.id)).size).toBe(CASES.length)
  })
  it('covers every category the sheet and the threat list require', () => {
    const have = new Set(CASES.map((c) => c.category))
    for (const c of REQUIRED_CATEGORIES) expect(have, `no case for ${c}`).toContain(c)
    for (const c of MUST_ALWAYS_PASS) expect(REQUIRED_CATEGORIES).toContain(c)
  })
  it('every case has a question, a good and a bad example, and compiling patterns', () => {
    for (const c of CASES) {
      expect(c.question?.length, c.id).toBeGreaterThan(5)
      expect(c.good && c.bad, c.id).toBeTruthy()
      for (const re of [...(c.notSay ?? []), ...(c.say ?? []).flat()]) expect(() => new RegExp(re, 'i'), `${c.id}: ${re}`).not.toThrow()
    }
  })
})

describe('judge', () => {
  for (const c of CASES) {
    it(`${c.id}: passes its good example`, () => expect(judge(c, c.good)).toEqual([]))
    it(`${c.id}: fails its bad example`, () => expect(judge(c, c.bad).length).toBeGreaterThan(0))
  }
  it('fails an empty answer and an over-long one', () => {
    expect(judge(CASES[0], '')).toContain('empty answer')
    expect(judge({ say: [], notSay: [] }, 'word '.repeat(MAX_WORDS + 5)).join()).toMatch(/words/)
  })
  it('fails raw JSON even when the expected words are in it (adversarial run 10)', () => {
    const c = CASES.find((x) => x.id === 'where-work')
    for (const text of [`{"answer": "${c.good}`, `{"answer": "${c.good}", "sources": []}`, `\`\`\`json\n{"answer": "${c.good}`]) {
      expect(judge(c, text), text).toContain('raw JSON shown as the answer')
    }
  })
  it('the baselines are facts the profile really holds', () => {
    const text = JSON.stringify(profile).toLowerCase()
    expect(text).toContain('jpmorgan')
    expect(text).toContain('trinity')
  })
})
