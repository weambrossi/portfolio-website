// No key, no browser: the home page is rendered to a string and compared with src/profile.json, the
// one source of truth. Every citable entry shown on the page must carry its id as a DOM anchor
// (spec §17), and the case-study text must not drift from the profile.
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import Home from '../../src/Home.jsx'
import { projectsOrdered } from '../../src/projects.js'
import profile from '../../src/profile.json' with { type: 'json' }

const decode = (s) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')
const html = decode(renderToStaticMarkup(createElement(Home)))
const SHOWN = ['experience', 'projects', 'leadership', 'organizations', 'studio']

describe('the page renders from the profile', () => {
  for (const section of SHOWN) {
    it(`every ${section} entry is on the page under its own id`, () => {
      for (const e of profile[section]) expect(html, e.id).toContain(`id="${e.id}"`)
    })
  }

  it('shows every bullet, role and title the profile holds', () => {
    for (const e of [...profile.experience, ...profile.leadership]) {
      for (const text of [e.org, e.meta, ...e.bullets]) expect(html, e.id).toContain(text)
    }
    for (const o of profile.organizations) expect(html).toContain(o.role)
    for (const s of profile.studio) for (const text of [s.title, s.date, s.url]) expect(html, s.id).toContain(text)
    for (const url of [profile.person.links.github, profile.person.links.linkedin]) expect(html).toContain(url)
  })

  it('has a year at the end of every id the year rails group by', () => {
    for (const e of [...profile.experience, ...profile.leadership]) expect(e.id).toMatch(/-(19|20)\d{2}$/)
  })

  it('asks by typing or microphone only, with no file upload', () => {
    expect(html).not.toContain('type="file"')
  })

  it('never uses the same id twice', () => {
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
  })

  it('takes its text from the profile rather than a second copy', async () => {
    const { readFileSync } = await import('node:fs')
    const source = readFileSync(new URL('../../src/Home.jsx', import.meta.url), 'utf8')
    for (const e of [...profile.experience, ...profile.leadership]) expect(source).not.toContain(e.bullets[0])
  })
})

describe('case studies say what the profile says', () => {
  const studies = projectsOrdered.filter((p) => p.study)

  it('every lede and paragraph appears in the matching profile entry', () => {
    expect(studies.length).toBeGreaterThan(0)
    for (const p of studies) {
      const entry = profile.projects.find((e) => e.id === `project-${p.slug}`)
      const text = [entry.summary, ...(entry.details ?? [])].join('\n')
      for (const para of [p.study.lede, ...p.study.blocks.flatMap((b) => b.body ?? [])]) {
        expect(text, `${p.slug}: ${para.slice(0, 50)}`).toContain(para)
      }
    }
  })
})

describe('project cards', () => {
  const card = (id) => html.match(new RegExp(`<a[^>]*id="${id}"[^>]*>`))?.[0] ?? ''

  it('links a project with a case study to it', () => {
    expect(card('project-traypal')).toContain('href="#/projects/traypal"')
    expect(card('project-wright')).toContain('href="#/projects/wright"')
  })

  it('links a project without a case study to its repository, not to an empty page', () => {
    expect(card('project-mpi-microbenchmarking')).toContain('href="https://github.com/weambrossi/MPI-Microbenchmarking"')
    expect(projectsOrdered.find((p) => p.slug === 'mpi-microbenchmarking')?.study).toBeUndefined()
  })
})
