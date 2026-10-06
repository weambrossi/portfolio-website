// Guards the profile's honesty rules: unique citable ids, all four
// questions answered, no placeholder projects, and every id on the page.
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import profile from '../src/profile.json'
import Home from '../src/Home.jsx'
import { projectsOrdered } from '../src/projects.js'

const citableIds = [
  ...profile.experience.flatMap((g) => g.entries.map((e) => e.id)),
  ...profile.leadership.flatMap((g) => g.entries.map((e) => e.id)),
  ...profile.organizations.map((o) => o.id),
  ...profile.studio.map((s) => s.id),
  ...profile.projects.map((p) => p.id),
]
const allIds = [...citableIds, ...profile.facts.map((f) => f.id), ...profile.notYet.map((n) => n.id)]

describe('profile.json', () => {
  it('has unique ids', () => {
    const dupes = allIds.filter((id, i) => allIds.indexOf(id) !== i)
    expect(dupes).toEqual([])
  })

  it('gives every citable entry an id', () => {
    expect(citableIds.every((id) => typeof id === 'string' && id.length > 0)).toBe(true)
  })

  it('answers all four questions for every project', () => {
    for (const p of profile.projects) {
      for (const field of ['what', 'why', 'breaks', 'learned']) {
        expect(p.annotation?.[field], `${p.id}.annotation.${field}`).toMatch(/\S{3,}/)
      }
    }
  })

  it('contains only shipped projects with a case study', () => {
    for (const p of profile.projects) {
      expect(p.status, p.id).toBe('shipped')
      expect(p.study, p.id).toBeTruthy()
    }
  })

  it('keeps placeholder cards out of the profile', () => {
    const profileSlugs = profile.projects.map((p) => p.slug)
    const placeholders = projectsOrdered.filter((p) => !p.study).map((p) => p.slug)
    expect(placeholders.length).toBeGreaterThan(0)
    expect(placeholders.filter((s) => profileSlugs.includes(s))).toEqual([])
  })

  it('gives every not-yet item a reason', () => {
    for (const n of profile.notYet) expect(n.why, n.id).toMatch(/\S{10,}/)
  })

  it('uses null, not placeholder text, for unwritten facts', () => {
    for (const f of profile.facts) {
      if (f.a !== null) expect(f.a, f.id).not.toMatch(/TODO|TBD/i)
    }
  })
})

describe('homepage', () => {
  const html = renderToStaticMarkup(createElement(Home))

  it.each(citableIds)('renders an element with id "%s"', (id) => {
    expect(html).toContain(`id="${id}"`)
  })
})
