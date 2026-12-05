// No key: every project card is backed by a profile entry, so the page shows nothing the profile
// (and so the chatbot) does not know. Delete this file together with reverting the commit that added
// it if a placeholder card is meant to come back.
import { describe, expect, it } from 'vitest'
import { projectsOrdered } from '../../src/projects.js'
import profile from '../../src/profile.json' with { type: 'json' }

describe('project cards', () => {
  it('are exactly the profile projects', () => {
    expect(projectsOrdered.map((p) => p.id)).toEqual(profile.projects.map((p) => p.id))
  })
})
