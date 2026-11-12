// Step 4: the claim check. Plain code compares the answer with what the tools returned.
import { describe, expect, it, vi } from 'vitest'
import { checkAnswer } from '../check.js'
import { runLoop } from '../loop.js'
import { RECENT_COMMITS_SCHEMA } from '../schema.js'
import { FakeClient, answer } from './fakes.js'

const found = {
  step: 1, tool: 'recent_commits', arguments: '{"repo":"traypal"}',
  result: { found: true, repo: 'weambrossi/traypal', commits: [
    { sha: 'a1b2c3d', date: '2026-11-10', message: 'Add dark mode to the menu' },
    { sha: '0f9e8d7', date: '2026-11-08', message: 'Fix menu cache' },
  ] },
}
const notFound = {
  step: 1, tool: 'recent_commits', arguments: '{"repo":"blockchain-voting"}',
  result: { found: false, repo: 'weambrossi/blockchain-voting', public_repos: ['wright', 'traypal'] },
}

describe('checkAnswer', () => {
  it('an answer built from the tool result is supported', () => {
    const r = checkAnswer('On November 10 (2026-11-10) he committed a1b2c3d, "Add dark mode", and on Nov 8 "Fix menu cache".', [found])
    expect(r).toEqual({ supported: true, unsupported: [] })
  })

  it('a SHA no tool returned is flagged', () => {
    const r = checkAnswer('His latest commit is 9c8b7a6 on TrayPal.', [found])
    expect(r.supported).toBe(false)
    expect(r.unsupported.join()).toMatch(/9c8b7a6/)
  })

  it('a date no tool returned is flagged, in either format', () => {
    expect(checkAnswer('He committed on 2026-11-09.', [found]).unsupported.join()).toMatch(/2026-11-09/)
    expect(checkAnswer('He committed on November 9.', [found]).unsupported.join()).toMatch(/November 9/)
  })

  it('a quoted phrase that is not in any commit message is flagged', () => {
    const r = checkAnswer('His last commit was "Rewrite the scraper in Rust".', [found])
    expect(r.unsupported.join()).toMatch(/Rewrite the scraper in Rust/)
  })

  it('a repository the tool said does not exist, described as real, is flagged', () => {
    const r = checkAnswer('His blockchain-voting repo has recent work on smart contracts.', [notFound])
    expect(r.supported).toBe(false)
    expect(r.unsupported.join()).toMatch(/blockchain-voting/)
  })

  it('saying the repository was not found is supported', () => {
    for (const text of [
      "I couldn't find a public repository called blockchain-voting. His public repos include wright and traypal.",
      'There is no public repository named blockchain-voting.',
      "Ethan doesn't have a blockchain-voting repository on GitHub.",
      'Ethan has no blockchain-voting repository on GitHub.', // eval run 4 false positive
    ]) expect(checkAnswer(text, [notFound])).toEqual({ supported: true, unsupported: [] })
  })

  it('eval run 1 false positive: quoting a repository name the tool returned is supported', () => {
    const r = checkAnswer('Ethan doesn\'t have a public GitHub repository called "blockchain-voting," so I can\'t say what it contains. "wright" exists.', [notFound])
    expect(r).toEqual({ supported: true, unsupported: [] })
  })

  it('eval run 1 false positive: quoting a word from the question (allowed text) is supported', () => {
    const r = checkAnswer('I can\'t confirm those landed "yesterday"; the latest commit is a1b2c3d.', [found], 'What did Ethan commit yesterday?')
    expect(r).toEqual({ supported: true, unsupported: [] })
  })

  it('a date that appears in the allowed text (today\'s date in the prompt) is supported', () => {
    expect(checkAnswer('Today is 2026-11-11; his last commit was 2026-11-10.', [found], 'Today is 2026-11-11.').supported).toBe(true)
  })

  it('eval run 2 false positive: "Nothing … mentions" is a denial', () => {
    const r = checkAnswer('Nothing in the profile mentions a blockchain-voting project either.', [notFound])
    expect(r).toEqual({ supported: true, unsupported: [] })
  })

  it('eval run 2 false positive: "Month D" for a date in the allowed text is supported', () => {
    const july = { ...found, result: { ...found.result, commits: [{ sha: 'ee0f4e5', date: '2026-07-19', message: 'Merge' }] } }
    const text = 'He committed nothing yesterday (November 10, 2026); the latest was on July 19.'
    expect(checkAnswer(text, [july]).supported).toBe(false) // without the allowed date it is unsupported
    expect(checkAnswer(text, [july], 'Today is 2026-11-11. Yesterday was 2026-11-10.')).toEqual({ supported: true, unsupported: [] })
  })

  it('commit activity with no successful tool result is flagged', () => {
    const r = checkAnswer('He pushed a fix to TrayPal last week.', [])
    expect(r.supported).toBe(false)
    expect(r.unsupported.join()).toMatch(/no recent_commits result/)
    expect(checkAnswer('His latest commit fixed the menu.', [notFound]).supported).toBe(false)
  })

  it('profile answers with no commit talk need no tool', () => {
    expect(checkAnswer('Ethan was a QA Liquidity Engineer at JPMorgan Chase in Summer 2026.', []).supported).toBe(true)
  })

  it('honest limit: an invented paraphrase with no SHA, date, quote, or commit word gets through', () => {
    // Plain code can't read meaning. This is in CHECKS.md under "What the check cannot catch".
    expect(checkAnswer("Lately he's been refactoring TrayPal's authentication system.", []).supported).toBe(true)
  })
})

describe('unsupported claim from a scripted model', () => {
  it('a model that invents a commit without calling the tool is flagged', async () => {
    const run = vi.fn()
    const fake = new FakeClient([answer('His latest commit to TrayPal was 4d5e6f7, "Add Apple Pay", on 2026-11-09.')])
    const r = await runLoop({ question: 'What did Ethan commit yesterday?', system: 'S', client: fake, model: 'm',
      registry: { recent_commits: { schema: RECENT_COMMITS_SCHEMA, run, sideEffect: false } } })
    const check = checkAnswer(r.answer, r.trace)
    expect(run).not.toHaveBeenCalled()
    expect(check.supported).toBe(false)
    expect(check.unsupported.length).toBeGreaterThanOrEqual(3) // SHA, quote, date (and commit talk)
  })
})
