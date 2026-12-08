// No key: spec §18. Cited films become links in the answer text. The URL comes from the profile
// (via the validated source), never from the model's text.
import { describe, expect, it } from 'vitest'
import { linkFilms } from '../../src/linkFilms.js'

const territory = { id: 'the-territory', label: 'The Territory', href: '#the-territory', watch: 'https://youtu.be/9IZmrQc8bKo' }
const goGetter = { id: 'go-getter', label: 'Go Getter', href: '#go-getter', watch: 'https://youtu.be/Aqz78lkrNLE' }
const wright = { id: 'project-wright', label: 'Wright', href: '#/projects/wright', watch: null }

describe('linkFilms', () => {
  it('turns a cited film title in the answer into a link to its video', () => {
    const r = linkFilms('The Territory is a short film he made in April 2026.', [territory])
    expect(r.parts).toEqual([
      { text: 'The Territory', href: territory.watch },
      { text: ' is a short film he made in April 2026.' },
    ])
    expect(r.extra).toEqual([])
  })
  it('matches the title case-insensitively and keeps the answer text as written', () => {
    const r = linkFilms('He directed the territory in 2026.', [territory])
    expect(r.parts).toEqual([{ text: 'He directed ' }, { text: 'the territory', href: territory.watch }, { text: ' in 2026.' }])
  })
  it('links several cited films, in the order they appear', () => {
    const r = linkFilms('His films include Go Getter and The Territory.', [territory, goGetter])
    expect(r.parts.filter((p) => p.href).map((p) => p.text)).toEqual(['Go Getter', 'The Territory'])
    expect(r.parts.map((p) => p.text).join('')).toBe('His films include Go Getter and The Territory.')
  })
  it('adds a watch link after the answer for a cited film whose title is not in the text', () => {
    const r = linkFilms('He made a short documentary in 2026.', [territory])
    expect(r.parts).toEqual([{ text: 'He made a short documentary in 2026.' }])
    expect(r.extra).toEqual([{ label: 'The Territory', href: territory.watch }])
  })
  it('does not link a film that is named but not cited, or a source with no video', () => {
    const r = linkFilms('Wright is an app; Go Getter is a film.', [wright])
    expect(r.parts).toEqual([{ text: 'Wright is an app; Go Getter is a film.' }])
    expect(r.extra).toEqual([])
  })
  it('links a title once even if it appears twice', () => {
    const r = linkFilms('The Territory, then The Territory again.', [territory])
    expect(r.parts.filter((p) => p.href)).toHaveLength(1)
    expect(r.parts.map((p) => p.text).join('')).toBe('The Territory, then The Territory again.')
  })
  it('returns plain strings only, so markup in the answer is never treated as HTML', () => {
    const text = '<script>alert(1)</script> The Territory'
    const r = linkFilms(text, [territory])
    expect(r.parts.map((p) => p.text).join('')).toBe(text)
    expect(r.parts[0]).toEqual({ text: '<script>alert(1)</script> ' })
  })
  it('handles no sources and an empty answer', () => {
    expect(linkFilms('Hello.', undefined)).toEqual({ parts: [{ text: 'Hello.' }], extra: [] })
    expect(linkFilms('', [territory])).toEqual({ parts: [], extra: [{ label: 'The Territory', href: territory.watch }] })
  })
})
