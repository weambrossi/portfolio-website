// No key, no model: the profile must not contradict itself, and the page text that shows the same
// facts (src/Home.jsx, src/projects.js) must say what the profile says. Facts Ethan confirmed
// (Dec 2026): the 2026 JPMorgan role was an internship; TrayPal's iOS app is Expo/React Native;
// he has done HPC work (MPI-Microbenchmarking).
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import profile from '../../src/profile.json' with { type: 'json' }

const home = readFileSync(new URL('../../src/Home.jsx', import.meta.url), 'utf8')
const projectsJs = readFileSync(new URL('../../src/projects.js', import.meta.url), 'utf8')
const all = (v) => JSON.stringify(v)

describe('JPMorgan 2026 role', () => {
  const entry = profile.experience.find((e) => e.id === 'exp-jpmorgan-chase-2026')

  it('says it was an internship', () => {
    expect(entry.meta).toMatch(/intern/i)
    expect(entry.meta).toMatch(/Summer 2026/)
  })

  it('reads the same on the page as in the profile', () => {
    expect(home).toContain(`meta: '${entry.meta}'`)
  })
})

describe('TrayPal iOS app', () => {
  const traypal = profile.projects.find((p) => p.id === 'project-traypal')

  it('is described as Expo / React Native, never as native Swift', () => {
    expect(all(traypal)).toMatch(/Expo/)
    expect(all(traypal)).toMatch(/React Native/)
    expect(all(traypal)).not.toMatch(/native iOS/i)
    expect(projectsJs).not.toMatch(/native iOS/i)
  })

  it('does not contradict the native-Swift not-yet entry', () => {
    const entry = profile.notYet.find((n) => n.id === 'notyet-native-ios')
    expect(entry.why).toMatch(/Expo\/React Native/)
    expect(entry.why).toMatch(/Swift/)
  })
})

describe('HPC', () => {
  const mpi = profile.projects.find((p) => /MPI-Microbenchmarking/.test(all(p.links ?? [])))

  it('is not listed as something Ethan has not done', () => {
    expect(profile.notYet.some((n) => /high-performance|\bHPC\b/i.test(all(n)))).toBe(false)
  })

  it('has the MPI-Microbenchmarking repository as his own project', () => {
    expect(mpi).toBeDefined()
    expect(mpi.links).toContain('https://github.com/weambrossi/MPI-Microbenchmarking')
    expect(mpi.status).toBe('shipped')
    expect(mpi.summary).toMatch(/MPI/)
    expect(mpi.summary).toMatch(/\bI\b|\bmy\b/i) // first person, like the other entries
  })

  it('follows the same shape as every other project entry', () => {
    for (const p of profile.projects) {
      expect(p.id).toMatch(/^project-/)
      for (const k of ['title', 'type', 'role', 'year', 'status', 'summary']) expect(p[k], `${p.id}.${k}`).toBeTruthy()
    }
  })
})

describe('profile ids', () => {
  it('are unique across every citable entry', () => {
    const ids = [
      ...profile.experience, ...profile.leadership, ...profile.organizations,
      ...profile.projects, ...profile.studio, ...profile.facts, ...profile.notYet,
    ].map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
