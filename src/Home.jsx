import { useEffect, useRef, useState } from 'react'
import { projectGroups, projectsOrdered } from './projects.js'
import profile from './profile.json'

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
const EMAIL = profile.person.links.email
const GITHUB_URL = profile.person.links.github
const LINKEDIN_URL = profile.person.links.linkedin

// Minimal "ask about me" prompt floating mid-hero. Interface only for now —
// submitting just clears the field until the chat backend exists.
function HeroChat() {
  const [value, setValue] = useState('')
  const [focused, setFocused] = useState(false)
  const inputRef = useRef(null)

  // Type-to-chat: focus on load, and any printable key pressed while the
  // hero is on screen (and nothing else is focused) lands in the input.
  useEffect(() => {
    const input = inputRef.current
    input.focus({ preventScroll: true })

    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return
      const active = document.activeElement
      if (active === input) return
      if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return
      const rect = input.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > window.innerHeight) return
      input.focus({ preventScroll: true })
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    setValue('')
  }

  return (
    <form className="hero-chat" onSubmit={handleSubmit}>
      <input
        ref={inputRef}
        className="hero-chat-input"
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder="Ask about me"
        aria-label="Ask about me"
        autoComplete="off"
        spellCheck="false"
      />
      {/* Stand-in caret while idle; the native one takes over on focus */}
      {!value && !focused && (
        <span className="hero-chat-caret" aria-hidden="true" />
      )}
    </form>
  )
}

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

// Reverse-chronological work history, grouped by year for the jump-nav.
const experience = profile.experience

// Leadership & mentorship history — same shape as experience, grouped by year.
// Ids are prefixed `l` so anchors don't collide with the experience rail.
const leadership = profile.leadership

// Ongoing campus roles — rendered as a plain list, not bullet points.
const organizations = profile.organizations

// Studio — films & experiments, newest first. No case studies; each card links
// out to YouTube. `thumb` lives in public/studio/ (omit it to show the gray
// placeholder until one exists).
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

// Rail years + per-year anchor slugs, derived from reading order.
const projYears = []
const yearFirstSlug = {}
for (const item of projectsOrdered) {
  if (!(item.year in yearFirstSlug)) {
    yearFirstSlug[item.year] = item.slug
    projYears.push({ id: `yp${item.year}`, year: item.year })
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
          <section className="section hero" id="hero">
            <HeroChat />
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
                          id={yearFirstSlug[p.year] === p.slug ? `yp${p.year}` : undefined}
                          className="proj-card"
                          href={`#/projects/${p.slug}`}
                          key={p.slug}
                        >
                          {p.cover ? (
                            <div
                              id={p.id}
                              className="proj-image proj-cover"
                              style={{ aspectRatio: p.ratio, background: p.cover.bg }}
                            >
                              <img
                                src={p.cover.logo}
                                alt={`${p.title} logo`}
                                style={{ width: p.cover.width }}
                              />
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
                          {item.thumb && (
                            <img src={item.thumb} alt="" loading="lazy" />
                          )}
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
