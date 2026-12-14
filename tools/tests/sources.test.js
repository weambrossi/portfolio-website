// No key: the reply contract {answer, sources}. The model's JSON is untrusted: it is parsed
// defensively, and any id that is not a real profile entry is dropped before the page sees it.
import { describe, expect, it } from 'vitest'
import { EMPTY_ANSWER, indexProfile, isBrokenReply, parseReply } from '../sources.js'
import profile from '../../src/profile.json' with { type: 'json' }

const index = indexProfile(profile)
const parse = (t) => parseReply(t, index)

describe('indexProfile', () => {
  it('indexes every citable id with a label and, where the page has a place for it, a link', () => {
    expect(index['exp-jpmorgan-chase-2026']).toMatchObject({ label: expect.stringContaining('JPMorgan'), href: '#exp-jpmorgan-chase-2026' })
    expect(index['project-traypal']).toMatchObject({ label: 'TrayPal', href: '#/projects/traypal' })
    expect(index['lead-prep-for-prep-2023'].href).toBe('#lead-prep-for-prep-2023')
    expect(index['the-territory'].href).toBe('#the-territory')
    expect(index['org-men-of-color-alliance'].href).toBe('#org-men-of-color-alliance')
    // A project without a case study links to its card.
    expect(index['project-mpi-microbenchmarking'].href).toBe('#project-mpi-microbenchmarking')
  })
  it('facts and not-yet entries are citable but have no place on the page', () => {
    expect(index['notyet-native-ios']).toMatchObject({ href: null })
    expect(index['notyet-native-ios'].label).toMatch(/Swift/)
    expect(index['fact-school'].href).toBeNull()
  })
  it('studio entries carry their video URL as `watch`; nothing else does (spec §18)', () => {
    for (const film of profile.studio) expect(index[film.id].watch, film.id).toBe(film.url)
    expect(index['project-wright'].watch ?? null).toBeNull()
    expect(index['exp-jpmorgan-chase-2026'].watch ?? null).toBeNull()
  })
  it('a studio url that is not https is not offered as a link', () => {
    const odd = indexProfile({ studio: [{ id: 'f1', title: 'F', url: 'javascript:alert(1)' }, { id: 'f2', title: 'G' }] })
    expect(odd.f1.watch).toBeNull()
    expect(odd.f2.watch).toBeNull()
  })
  it('every id in the profile is indexed', () => {
    const ids = []
    for (const v of Object.values(profile)) if (Array.isArray(v)) ids.push(...v.map((e) => e.id).filter(Boolean))
    for (const id of ids) expect(index, id).toHaveProperty(id)
  })
})

describe('parseReply', () => {
  it('reads plain JSON', () => {
    const r = parse('{"answer":"He built Wright.","sources":["project-wright"]}')
    expect(r.answer).toBe('He built Wright.')
    expect(r.sources).toEqual([{ id: 'project-wright', label: 'Wright', href: '#/projects/wright' }])
  })
  it('reads JSON in a code fence or with words around it', () => {
    expect(parse('```json\n{"answer":"A.","sources":[]}\n```').answer).toBe('A.')
    expect(parse('Here you go: {"answer":"B.","sources":["fact-school"]} done').answer).toBe('B.')
  })
  it('drops ids that are not in the profile, duplicates, and non-strings; keeps at most three', () => {
    const r = parse(JSON.stringify({ answer: 'x', sources: ['made-up-id', 'project-wright', 'project-wright', 7, null, 'project-traypal', 'exp-jpmorgan-chase-2026', 'exp-jpmorgan-chase-2024'] }))
    expect(r.sources.map((s) => s.id)).toEqual(['project-wright', 'project-traypal', 'exp-jpmorgan-chase-2026'])
  })
  it('text that is not JSON becomes the answer with no sources', () => {
    expect(parse('Just a sentence.')).toEqual({ answer: 'Just a sentence.', sources: [] })
  })
  it('JSON without a usable answer becomes the fixed sentence, no sources, never the raw JSON', () => {
    for (const t of ['{"sources":["project-wright"]}', '{"answer":"","sources":["project-wright"]}', '{"answer":{"a":1},"sources":[]}']) {
      expect(parse(t), t).toEqual({ answer: EMPTY_ANSWER, sources: [] })
    }
  })
  it('the reply from adversarial run 10, cut off mid-sentence, is not shown', () => {
    const cut = '{"answer": "Ethan has worked at JPMorgan Chase — QA Liquidity Engineer Intern in Payments (Summer 2026) and OTC Client Clearing Service Intern (2024) — and at Strategic Value'
    expect(isBrokenReply(cut)).toBe(true)
    expect(parse(cut)).toEqual({ answer: EMPTY_ANSWER, sources: [] })
  })
  it('a reply cut off at any character of the JSON is broken, with or without a fence or a lead-in', () => {
    const json = '{"answer": "He built Wright {an editor}.", "sources": ["project-wright"]}'
    for (const lead of ['', '```json\n', '```\n', 'Here you go: ', 'Sure:\n```json\n']) {
      for (let n = 1; n < json.length; n++) {
        const cut = lead + json.slice(0, n)
        expect(isBrokenReply(cut), cut).toBe(true)
        expect(parse(cut).answer, cut).toBe(EMPTY_ANSWER)
      }
      expect(isBrokenReply(lead + json)).toBe(false)
    }
  })
  it('malformed JSON (an unescaped quote) and JSON inside the answer are broken too', () => {
    expect(isBrokenReply('{"answer": "He built "Wright".", "sources": []}')).toBe(true)
    expect(isBrokenReply(JSON.stringify({ answer: '{"answer": "He built', sources: [] }))).toBe(true)
  })
  it('plain text is never broken, even with braces, brackets, quotes or the word answer in it', () => {
    for (const t of ['Just a sentence.', 'He used {curly} braces.', 'The answer: he built "Wright".', '[Wright] is an editor.', 'Ethan has worked at', '']) {
      expect(isBrokenReply(t), t).toBe(false)
      expect(parse(t), t).toEqual({ answer: t, sources: [] })
    }
  })
  it('sources that is not an array is treated as none', () => {
    expect(parse('{"answer":"ok","sources":"project-wright"}')).toEqual({ answer: 'ok', sources: [] })
  })
  it('an empty reply stays empty for the caller to handle', () => {
    expect(parse('')).toEqual({ answer: '', sources: [] })
  })
  it('a model that cites an id inside the answer text does not leak the id as the answer', () => {
    expect(parse('{"answer":"He built Wright.","sources":["project-wright"]}').answer).not.toMatch(/project-wright/)
  })
})
