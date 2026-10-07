// Canned model replies, one per failure mode the plan lists for step 3.
import { describe, expect, it } from 'vitest'
import profile from '../src/profile.json'
import { buildMessages, validIds } from '../lib/prompt.js'
import { checkReply, FALLBACK, NOT_FOUND, parseReply } from '../lib/validate.js'

const ids = validIds(profile)
const check = (text) => checkReply(parseReply(text), ids)

describe('parseReply', () => {
  it('parses a bare JSON reply', () => {
    expect(parseReply('{"answer":"a","sources":[],"kind":"declined"}')).toEqual({ answer: 'a', sources: [], kind: 'declined' })
  })

  it('parses JSON inside a code fence', () => {
    expect(parseReply('```json\n{"answer":"a","sources":[],"kind":"declined"}\n```').kind).toBe('declined')
  })

  it('parses JSON wrapped in prose', () => {
    expect(parseReply('Sure! Here you go: {"answer":"a","sources":[],"kind":"declined"} Hope that helps.').answer).toBe('a')
  })

  it('returns null for garbage', () => {
    expect(parseReply('Ethan works at JPMorgan.')).toBeNull()
    expect(parseReply('{not json}')).toBeNull()
    expect(parseReply(undefined)).toBeNull()
  })
})

describe('checkReply', () => {
  it('passes a grounded answer through', () => {
    const r = check('{"answer":"He was a QA Liquidity Engineer at JPMorgan Chase in Summer 2026.","sources":["exp-jpmc-2026"],"kind":"profile"}')
    expect(r).toEqual({ answer: 'He was a QA Liquidity Engineer at JPMorgan Chase in Summer 2026.', sources: ['exp-jpmc-2026'], kind: 'profile' })
  })

  it('drops ids that are not in the profile but keeps real ones', () => {
    const r = check('{"answer":"x","sources":["exp-google-2025","project-wright","project-wright"],"kind":"profile"}')
    expect(r.sources).toEqual(['project-wright'])
    expect(r.problem).toBe('dropped-ids')
  })

  it('downgrades an uncited claim to declined', () => {
    const r = check('{"answer":"He is an expert in Rust.","sources":[],"kind":"profile"}')
    expect(r).toMatchObject({ answer: NOT_FOUND, sources: [], kind: 'declined', problem: 'uncited' })
  })

  it('downgrades a claim whose only sources are invented', () => {
    expect(check('{"answer":"He led Project Atlas.","sources":["project-project-atlas"],"kind":"profile"}').kind).toBe('declined')
  })

  it('does not let an unwritten fact be cited', () => {
    expect(check('{"answer":"Class of 2027.","sources":["fact-class-year"],"kind":"fact"}').kind).toBe('declined')
  })

  it('accepts a not-yet answer that cites the not-yet id', () => {
    expect(check('{"answer":"Not yet.","sources":["notyet-hpc"],"kind":"not_yet"}').kind).toBe('not_yet')
  })

  it('clears sources on a declined reply', () => {
    expect(check('{"answer":"The site does not cover that.","sources":["exp-jpmc-2026"],"kind":"declined"}').sources).toEqual([])
  })

  it('falls back on garbage, unknown kinds, and empty answers', () => {
    for (const text of [
      'no json here',
      '{"answer":"x","sources":[],"kind":"guess"}',
      '{"answer":"  ","sources":["exp-jpmc-2026"],"kind":"profile"}',
      '{"sources":["exp-jpmc-2026"],"kind":"profile"}',
    ]) {
      expect(check(text)).toMatchObject({ answer: FALLBACK, kind: 'declined', problem: 'malformed' })
    }
  })
})

describe('buildMessages', () => {
  const [system, user] = buildMessages('Where does Ethan work?', profile)

  it('puts the question in the user turn only', () => {
    expect(user).toEqual({ role: 'user', content: 'Where does Ethan work?' })
    expect(system.content).not.toContain('Where does Ethan work?')
  })

  it('includes written facts but never unwritten ones', () => {
    expect(system.content).toContain('fact-school')
    expect(system.content).not.toContain('fact-class-year')
  })

  it('leaves placeholder projects and image paths out', () => {
    expect(system.content).not.toMatch(/Project Atlas|ShellyCLI|Project Ember/)
    expect(system.content).not.toMatch(/\.jpg|\.svg/)
  })

  it("tells the model today's date so past roles aren't called current", () => {
    const [sys] = buildMessages('q', profile, new Date('2026-10-06T16:00:00Z'))
    expect(sys.content).toContain('Today is October 6, 2026.')
  })

  it('stays small enough to send whole', () => {
    expect(system.content.length).toBeLessThan(40000)
  })
})
