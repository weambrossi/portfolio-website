// No key: the skills and learning-goals sections (spec §17). A skill is only listed when its name
// appears, as written, in a shipped entry it cites; a learning goal only when it comes from a
// not-yet entry Ethan wrote. And the four-question annotation: what is still missing shows up as a
// todo in the test output instead of passing silently.
import { describe, expect, it } from 'vitest'
import profile from '../../src/profile.json' with { type: 'json' }
import { SYSTEM } from '../prompt.js'
import { indexProfile } from '../sources.js'

const shipped = new Map([
  ...profile.experience,
  ...profile.projects.filter((p) => p.status === 'shipped'),
].map((e) => [e.id, JSON.stringify(e)]))
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const mentions = (text, name) => new RegExp(`(?<![\\w])${escape(name)}(?![\\w+#])`).test(text)

describe('skills', () => {
  it('has a skills section', () => {
    expect(profile.skills?.length).toBeGreaterThan(0)
  })

  it('cites shipped work that names each skill', () => {
    for (const s of profile.skills ?? []) {
      expect(s.id).toMatch(/^skill-/)
      expect(s.evidence.length, s.name).toBeGreaterThan(0)
      for (const id of s.evidence) {
        expect(shipped.has(id), `${s.name}: ${id} is not a shipped entry`).toBe(true)
        expect(mentions(shipped.get(id), s.name), `${id} does not say "${s.name}"`).toBe(true)
      }
    }
  })

  // TrayPal is co-founded, so its stack line alone does not show who did what. A skill resting only
  // on it must be named in Ethan's own role, which for now means the Expo / React Native iOS app.
  it('does not claim a team project\'s whole stack as his own', () => {
    const own = ['React Native', 'Expo']
    for (const s of profile.skills ?? []) {
      if (s.evidence.every((id) => id === 'project-traypal')) expect(own, s.name).toContain(s.name)
    }
  })

  it('lists nothing that is also not-yet', () => {
    const notYet = profile.notYet.map((n) => n.skill.toLowerCase())
    for (const s of profile.skills ?? []) expect(notYet).not.toContain(s.name.toLowerCase())
  })
})

describe('learning goals', () => {
  it('has a learning-goals section, each goal traced to a not-yet entry', () => {
    expect(profile.learningGoals?.length).toBeGreaterThan(0)
    for (const g of profile.learningGoals ?? []) {
      expect(g.id).toMatch(/^goal-/)
      expect(g.goal).toBeTruthy()
      expect(profile.notYet.map((n) => n.id)).toContain(g.basis)
    }
  })

  it('both sections are citable', () => {
    const index = indexProfile(profile)
    for (const e of [...(profile.skills ?? []), ...(profile.learningGoals ?? [])]) {
      expect(index[e.id], e.id).toMatchObject({ label: e.name ?? e.goal, href: null })
    }
  })

  it('the prompt tells the model a learning goal is not shipped work', () => {
    expect(SYSTEM).toMatch(/learningGoals/)
    expect(SYSTEM).toMatch(/never (present|describe)[^.]*shipped/i)
  })
})

describe('four-question annotation', () => {
  for (const p of profile.projects) {
    if (!p.annotation) {
      it.todo(`${p.id}: no annotation yet (draft in ANNOTATION.md; only Ethan can confirm it)`)
      continue
    }
    it(`${p.id} answers all four questions`, () => {
      for (const k of ['what', 'why', 'breaks', 'learned']) expect(p.annotation[k], k).toBeTruthy()
    })
  }
})
