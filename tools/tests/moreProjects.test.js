// No key, no browser: spec §21. The three added projects each have a card that opens a case study,
// and every screenshot a study or card names exists under public/.
import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import Home from '../../src/Home.jsx'
import CaseStudy from '../../src/CaseStudy.jsx'
import { projectsOrdered } from '../../src/projects.js'

const SLUGS = ['curiodex', 'house-of-livvy', 'tucker', 'harkness']
const html = renderToStaticMarkup(createElement(Home))
const publicFile = (src) => new URL(`../../public${src}`, import.meta.url)

describe('added projects (spec §21)', () => {
  for (const slug of SLUGS) {
    it(`${slug}: the card links to its case study, which renders with screenshots`, () => {
      const card = html.match(new RegExp(`<a[^>]*id="project-${slug}"[^>]*>`))?.[0] ?? ''
      expect(card).toContain(`href="#/projects/${slug}"`)
      const page = renderToStaticMarkup(createElement(CaseStudy, { slug }))
      expect(page).not.toContain('Project not found')
      expect(page).toMatch(/<img[^>]*src="\/projects\//)
    })
  }

  it('every image a card or study names exists under public/', () => {
    for (const p of projectsOrdered) {
      const study = p.study ?? {}
      const srcs = [
        p.cover?.image, p.cover?.logo,
        ...(study.hero ?? []).map((i) => i.src),
        ...(study.blocks ?? []).flatMap((b) => (b.images ?? []).map((i) => i.src)),
      ].filter(Boolean)
      for (const src of srcs) expect(existsSync(publicFile(src)), `${p.slug}: ${src}`).toBe(true)
    }
  })

  it('every image has alt text', () => {
    for (const p of projectsOrdered.filter((x) => SLUGS.includes(x.slug))) {
      const imgs = [...p.study.hero, ...p.study.blocks.flatMap((b) => b.images ?? [])]
      for (const img of imgs) expect(img.alt, `${p.slug}: ${img.src}`).toBeTruthy()
    }
  })
})
