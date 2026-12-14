// No key: spec §24. Company names in an answer link to their Experience entry.
import { describe, expect, it } from 'vitest'
import { linkCompanies } from '../../src/linkCompanies.js'
import profile from '../../src/profile.json' with { type: 'json' }

const run = (text, ...ids) => linkCompanies([{ text }], ids.map((id) => ({ id })))
const links = (parts) => parts.filter((p) => p.anchor).map((p) => [p.text, p.anchor])
const joined = (parts) => parts.map((p) => p.text).join('')
const JPM = 'exp-jpmorgan-chase-2026'
const JPM24 = 'exp-jpmorgan-chase-2024'
const SVP = 'exp-strategic-value-partners-2025'
const TA = 'exp-trinity-college-dept-of-computer-science-2026'

describe('linkCompanies', () => {
  it('links every employer in a list of his jobs, cited or not, and leaves the text unchanged', () => {
    const text =
      'JPMorgan Chase (Payments QA Intern, Summer 2026; OTC Client Clearing Intern, Summer 2024), Strategic Value Partners (Software Engineering Intern, Summer 2025), and Trinity College (Undergraduate TA for Data Structures and Algorithms, Spring 2026).'
    const parts = run(text)
    expect(links(parts)).toEqual([['JPMorgan Chase', JPM], ['Strategic Value Partners', SVP], ['Trinity College', TA]])
    expect(joined(parts)).toBe(text)
  })
  it('goes to the cited stint when a company has two, else the newest', () => {
    expect(links(run('He worked in OTC clearing at JPMorgan Chase.', JPM24))).toEqual([['JPMorgan Chase', JPM24]])
    expect(links(run('He interned at JPMorgan.'))).toEqual([['JPMorgan', JPM]])
  })
  it('does not treat Trinity the school, or a Trinity group, as the teaching job', () => {
    expect(links(run('He studies at Trinity College.'))).toEqual([])
    expect(links(run('He was a TA and sings with the Trinity College Chapel Singers.'))).toEqual([])
    expect(links(run('He graded at Trinity College.', TA))).toEqual([['Trinity College', TA]])
  })
  it('links the full department name whole', () => {
    const org = 'Trinity College, Dept. of Computer Science'
    expect(links(run(`He was a TA at ${org}.`))).toEqual([[org, TA]])
  })
  it('links a company once and leaves film links alone', () => {
    expect(links(run('JPMorgan Chase, then JPMorgan Chase again.'))).toHaveLength(1)
    const film = [{ text: 'JPMorgan Chase', href: 'https://youtu.be/x' }]
    expect(linkCompanies(film, [])).toEqual(film)
  })
  it('only points at anchors the profile has, and handles an answer with no company', () => {
    const ids = profile.experience.map((e) => e.id)
    for (const e of profile.experience) expect(ids).toContain(links(run(`TA: ${e.org}`))[0][1])
    expect(linkCompanies([{ text: 'Hello.' }], undefined)).toEqual([{ text: 'Hello.' }])
    expect(linkCompanies([], [])).toEqual([])
  })
})
