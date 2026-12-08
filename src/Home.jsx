import { useCallback, useEffect, useRef, useState } from 'react'
import { projectGroups, projectsOrdered } from './projects.js'
import HeroChat from './HeroChat.jsx'
import profile from './profile.json' with { type: 'json' }

const sections = [
  { id: 'hero', label: null },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'leadership', label: 'Leadership' },
  { id: 'studio', label: 'Studio' },
  { id: 'contact', label: 'Contact' },
]

const navItems = sections.filter((s) => s.label)

// Shared by the hero links and the Contact section.
const { email: EMAIL, github: GITHUB_URL, linkedin: LINKEDIN_URL } = profile.person.links

// Responsive column count for the projects masonry.
const getProjCols = () => {
  if (typeof window === 'undefined') return 3
  const w = window.innerWidth
  return w > 1100 ? 3 : w > 720 ? 2 : 1
}

const relHeight = (item) => {
  const [w, h] = item.ratio.split('/').map((n) => parseFloat(n))
  return h / w + 0.4 // image height (relative) + caption allowance
}

// Masonry over layout groups: each group (one or more cards) is dropped as a
// unit into the shortest column, so grouped cards stay stacked together while
// the columns still balance and flow continuously (no per-year gap).
const distributeGroups = (groups, cols) => {
  const buckets = Array.from({ length: cols }, () => ({ items: [], h: 0 }))
  for (const group of groups) {
    const groupHeight = group.reduce((sum, item) => sum + relHeight(item), 0)
    let shortest = 0
    for (let c = 1; c < cols; c++) {
      if (buckets[c].h < buckets[shortest].h) shortest = c
    }
    buckets[shortest].items.push(...group)
    buckets[shortest].h += groupHeight
  }
  return buckets.map((b) => b.items)
}

// Work and mentorship history from the profile, grouped by the year that ends each entry's id
// (newest first, as listed) for the jump-nav. The rail anchors are `y2026`, `l2026`, ...
const byYear = (entries, prefix) => {
  const groups = []
  for (const entry of entries) {
    const year = entry.id.slice(-4)
    let group = groups.find((g) => g.year === year)
    if (!group) groups.push((group = { id: `${prefix}${year}`, year, entries: [] }))
    group.entries.push(entry)
  }
  return groups
}

const experience = byYear(profile.experience, 'y')
const leadership = byYear(profile.leadership, 'l')
// Ongoing campus roles — rendered as a plain list, not bullet points.
const organizations = profile.organizations
// Studio — films & experiments, newest first. No case studies; each card links
// out to YouTube. The thumbnail is public/studio/<id>.jpg.
const studio = profile.studio

// Responsive column count for the studio grid (matches the design spec).
const getStudioCols = () => {
  if (typeof window === 'undefined') return 2
  const w = window.innerWidth
  return w >= 1400 ? 3 : w > 720 ? 2 : 1
}

// Deal cards round-robin into columns so reading order runs left-to-right,
// row by row — the newest films land in the first row.
const distributeRows = (items, cols) =>
  Array.from({ length: cols }, (_, c) => items.filter((_, i) => i % cols === c))

// Rail years, derived from reading order; each anchors to the first card of its year (by its
// profile id, or `yp<year>` for a card the profile does not have).
const projYears = []
for (const item of projectsOrdered) {
  if (!projYears.some((g) => g.year === item.year)) {
    projYears.push({ id: item.id ?? `yp${item.year}`, year: item.year, slug: item.slug })
  }
}

// Anchor ids the scroll-spy watches, in document order.
const sectionIds = sections.map((s) => s.id)
const expYearIds = experience.map((g) => g.id)
const projYearIds = projYears.map((g) => g.id)
const leadYearIds = leadership.map((g) => g.id)

// Last id (in document order) whose element has crossed `line` (px from the
// top of the window); falls back to the first id.
const lastCrossed = (ids, line) => {
  let current = ids[0]
  for (const id of ids) {
    const el = document.getElementById(id)
    if (el && el.getBoundingClientRect().top <= line) current = id
  }
  return current
}

function Home() {
  const [index, setIndex] = useState(0)
  const [activeYear, setActiveYear] = useState(experience[0].id)
  const [activeProjYear, setActiveProjYear] = useState(projYears[0].id)
  const [activeLeadYear, setActiveLeadYear] = useState(leadership[0].id)
  const [projCols, setProjCols] = useState(getProjCols)
  const [studioCols, setStudioCols] = useState(getStudioCols)
  // The hero fades to the white chat view after the first question (spec §8).
  const [chatOpen, setChatOpen] = useState(false)
  const openChat = useCallback(() => setChatOpen(true), [])
  const viewportRef = useRef(null)

  // Scroll-spy: one continuous scroll drives the nav highlight and every
  // year rail. Something is "active" once it crosses 40% down the screen.
  useEffect(() => {
    const vp = viewportRef.current
    let frame = 0
    const update = () => {
      frame = 0
      const line = vp.clientHeight * 0.4
      setIndex(sectionIds.indexOf(lastCrossed(sectionIds, line)))
      setActiveYear(lastCrossed(expYearIds, line))
      setActiveProjYear(lastCrossed(projYearIds, line))
      setActiveLeadYear(lastCrossed(leadYearIds, line))
    }
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    update()
    vp.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.cancelAnimationFrame(frame)
      vp.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  // Arriving with a section hash (e.g. #projects from a case study's back
  // link) jumps straight to that section instead of the hero.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (id) document.getElementById(id)?.scrollIntoView({ block: 'start' })
  }, [])

  useEffect(() => {
    const onResize = () => {
      setProjCols(getProjCols())
      setStudioCols(getStudioCols())
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const scrollToId = (e, id) => {
    e.preventDefault()
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      {/* NAV — right-aligned, fixed */}
      <nav className="nav">
        <div className="nav-links">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={index === sections.findIndex((s) => s.id === item.id) ? 'active' : ''}
              onClick={(e) => scrollToId(e, item.id)}
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>

      {/* CONTINUOUS SCROLLER */}
      <div className="viewport" ref={viewportRef}>
        <div className="sections">
          {/* HERO */}
          <section className={`section hero${chatOpen ? ' is-chatting' : ''}`} id="hero">
            <HeroChat onOpen={openChat} />
            <div className="tagline-row">
              <p className="tagline">
                Curious about almost everything.
              </p>
              <p className="tagline-links">
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub
                </a>
                ,{' '}
                <a
                  href={LINKEDIN_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  LinkedIn
                </a>
                , <a href={`mailto:${EMAIL}`}>Email</a>
              </p>
            </div>
            <h1 className="wordmark">Walter Ambrossi</h1>
          </section>

          {/* EXPERIENCE — sticky left rail + job cards */}
          <section className="section experience" id="experience">
            <div className="exp-layout">
              <aside className="exp-rail">
                <div className="exp-rail-inner">
                  <h2 className="exp-rail-header">experience</h2>
                  <nav className="exp-years">
                    {experience.map((group) => (
                      <a
                        key={group.id}
                        href={`#${group.id}`}
                        className={activeYear === group.id ? 'active' : ''}
                        onClick={(e) => scrollToId(e, group.id)}
                      >
                        {group.year}
                      </a>
                    ))}
                  </nav>
                </div>
              </aside>

              <div className="exp-content">
                {experience.map((group) => (
                  <div className="exp-year-group" id={group.id} key={group.id}>
                    {group.entries.map((card) => (
                      <article className="exp-card" id={card.id} key={card.id}>
                        <h3 className="exp-card-title">{card.org}</h3>
                        <p className="exp-card-meta">{card.meta}</p>
                        <ul className="exp-card-bullets">
                          {card.bullets.map((b, bi) => (
                            <li key={bi}>{b}</li>
                          ))}
                        </ul>
                      </article>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* PROJECTS — masonry index; each card links to a case study */}
          <section className="section projects" id="projects">
            <div className="exp-layout">
              <aside className="exp-rail">
                <div className="exp-rail-inner">
                  <h2 className="exp-rail-header">projects</h2>
                  <nav className="exp-years">
                    {projYears.map((group) => (
                      <a
                        key={group.id}
                        href={`#${group.id}`}
                        className={activeProjYear === group.id ? 'active' : ''}
                        onClick={(e) => scrollToId(e, group.id)}
                      >
                        {group.year}
                      </a>
                    ))}
                  </nav>
                </div>
              </aside>

              <div className="exp-content proj-content">
                <div className="proj-masonry">
                  {distributeGroups(projectGroups, projCols).map((column, ci) => (
                    <div className="proj-col" key={ci}>
                      {column.map((p) => (
                        <a
                          id={p.id ?? projYears.find((g) => g.slug === p.slug)?.id}
                          className="proj-card"
                          href={p.href ?? `#/projects/${p.slug}`}
                          {...(p.href?.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                          key={p.slug}
                        >
                          {p.cover?.image ? (
                            <div className="proj-image proj-shot" style={{ aspectRatio: p.ratio }}>
                              <img src={p.cover.image} alt={p.cover.alt ?? ''} loading="lazy" style={{ objectPosition: p.cover.position }} />
                            </div>
                          ) : p.cover ? (
                            <div
                              className="proj-image proj-cover"
                              style={{ aspectRatio: p.ratio, background: p.cover.bg }}
                            >
                              {p.cover.logo ? (
                                <img
                                  src={p.cover.logo}
                                  alt={`${p.title} logo`}
                                  style={{ width: p.cover.width }}
                                />
                              ) : (
                                <span className="proj-cover-label" aria-hidden="true">{p.cover.label}</span>
                              )}
                            </div>
                          ) : (
                            <div
                              className="proj-image"
                              style={{ aspectRatio: p.ratio }}
                            />
                          )}
                          <h3 className="proj-title">{p.title}</h3>
                          <p className="proj-meta">
                            {p.type}
                            {'\u2003\u2003'}
                            {p.year}
                          </p>
                        </a>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* LEADERSHIP — same rail + cards as experience */}
          <section className="section leadership" id="leadership">
            <div className="exp-layout">
              <aside className="exp-rail">
                <div className="exp-rail-inner">
                  <h2 className="exp-rail-header">leadership</h2>
                  <nav className="exp-years">
                    {leadership.map((group) => (
                      <a
                        key={group.id}
                        href={`#${group.id}`}
                        className={activeLeadYear === group.id ? 'active' : ''}
                        onClick={(e) => scrollToId(e, group.id)}
                      >
                        {group.year}
                      </a>
                    ))}
                  </nav>
                </div>
              </aside>

              <div className="exp-content">
                {leadership.map((group) => (
                  <div className="exp-year-group" id={group.id} key={group.id}>
                    {group.entries.map((card) => (
                      <article className="exp-card" id={card.id} key={card.id}>
                        <h3 className="exp-card-title">{card.org}</h3>
                        <p className="exp-card-meta">{card.meta}</p>
                        <ul className="exp-card-bullets">
                          {card.bullets.map((b, bi) => (
                            <li key={bi}>{b}</li>
                          ))}
                        </ul>
                      </article>
                    ))}
                  </div>
                ))}

                {/* Ongoing campus roles — plain list, not bullets */}
                <div className="exp-year-group">
                  <article className="exp-card">
                    <h3 className="exp-card-title">Organizations</h3>
                    <ul className="exp-card-roles">
                      {organizations.map((o) => (
                        <li id={o.id} key={o.id}>
                          <span className="role-org">{o.org}</span>
                          <span className="role-title">, {o.role}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                </div>
              </div>
            </div>
          </section>

          {/* STUDIO — full-bleed masonry, no rail; cells link out to YouTube */}
          <section className="section studio" id="studio">
            <div className="studio-layout">
              <div className="studio-masonry">
                {distributeRows(studio, studioCols).map((column, ci) => (
                  <div className="studio-col" key={ci}>
                    {column.map((item) => (
                      <a
                        id={item.id}
                        className="studio-card"
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        key={item.id}
                      >
                        <div className="studio-thumb">
                          <img src={`/studio/${item.id}.jpg`} alt="" loading="lazy" />
                        </div>
                        <p className="studio-caption">
                          <span className="studio-title">{item.title}</span>
                          <span className="studio-date">{`, ${item.date}`}</span>
                        </p>
                      </a>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* CONTACT — same rail as experience; a quiet label / link list */}
          <section className="section contact" id="contact">
            <div className="exp-layout">
              <aside className="exp-rail">
                <div className="exp-rail-inner">
                  <h2 className="exp-rail-header">contact</h2>
                </div>
              </aside>

              <div className="contact-content">
                <ul className="contact-list">
                  <li>
                    <span className="contact-label">Email</span>
                    <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
                  </li>
                  <li>
                    <span className="contact-label">LinkedIn</span>
                    <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
                      walter-ambrossi
                    </a>
                  </li>
                  <li>
                    <span className="contact-label">GitHub</span>
                    <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
                      weambrossi
                    </a>
                  </li>
                </ul>
                <img
                  className="contact-portrait"
                  src="/portrait.webp"
                  alt="Portrait of Walter Ambrossi"
                  loading="lazy"
                />
              </div>
            </div>
            <footer className="contact-footer">
              <span>© {new Date().getFullYear()} Walter Ambrossi</span>
              <a href="#hero" onClick={(e) => scrollToId(e, 'hero')}>
                Back to top ↑
              </a>
            </footer>
          </section>
        </div>
      </div>
    </>
  )
}

export default Home
