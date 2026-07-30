import { useCallback, useEffect, useRef, useState } from 'react'

const sections = [
  { id: 'hero', label: null },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'leadership', label: 'Leadership' },
  { id: 'studio', label: 'Studio' },
  { id: 'contact', label: 'Contact' },
]

const navItems = sections.filter((s) => s.label)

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
const experience = [
  {
    id: 'y2026',
    year: '2026',
    entries: [
      {
        org: 'JPMorgan Chase',
        meta: 'QA Liquidity Engineer, Payments · Summer 2026',
        bullets: [
          'Built automated test coverage for liquidity-platform services, cutting manual regression time per release.',
          'Authored Playwright end-to-end suites validating payment flows across digital and platform solutions.',
          'Partnered with the Payments team to triage and reproduce production issues ahead of releases.',
        ],
      },
      {
        org: 'Trinity College, Dept. of Computer Science',
        meta: 'Undergraduate Teaching Assistant · Hartford, CT · Jan – May 2026',
        bullets: [
          'Supported a 13-student Data Structures and Algorithms course by grading assignments, running weekly labs, and providing real-time debugging help.',
          'Held TA sessions twice a week, offering individualized help on course concepts and code to improve student understanding and assignment completion.',
        ],
      },
    ],
  },
  {
    id: 'y2025',
    year: '2025',
    entries: [
      {
        org: 'Strategic Value Partners',
        meta: 'Software Engineering Intern · Greenwich, CT · Jun – Aug 2025',
        bullets: [
          'Engineered a scalable ASP.NET Core 8 MVC + Razor Pages application to modernize a legacy WPF fund-accounting dashboard used by firm-wide operations and trading teams.',
          'Integrated Geneva APIs with RabbitMQ to build asynchronous pipelines for portfolio refresh and trade transfer, eliminating manual workflows and supporting automated deployment.',
        ],
      },
    ],
  },
  {
    id: 'y2024',
    year: '2024',
    entries: [
      {
        org: 'JPMorgan Chase',
        meta: 'OTC Client Clearing Service Intern · New York, NY · Jun – Aug 2024',
        bullets: [
          'Built an Alteryx workflow to streamline the client roll-period process, increasing portfolio processing capacity 1.5x while reducing risk exposure from margin calls and settlement cycles.',
          'Built a compliance-monitoring tool in Alteryx to automatically detect unauthorized trades, strengthening pre-trade risk controls.',
        ],
      },
    ],
  },
]

// Leadership & mentorship history — same shape as experience, grouped by year.
// Ids are prefixed `l` so anchors don't collide with the experience rail.
const leadership = [
  {
    id: 'l2026',
    year: '2026',
    entries: [
      {
        org: 'Trinity College — Great Conversations Seminar',
        meta: 'First-Year Seminar Mentor · Hartford, CT · Fall 2026',
        bullets: [
          'Mentoring incoming students through the Great Conversations first-year seminar, supporting their academic transition and discussion-based coursework.',
        ],
      },
    ],
  },
  {
    id: 'l2025',
    year: '2025',
    entries: [
      {
        org: 'Trinity F1RST Pre-Orientation Program',
        meta: 'F1RST-GEN Mentor · Hartford, CT · Aug 2025 – May 2027',
        bullets: [
          'Supported a personal pod of 4 first-year students through 1-on-1 mentorship, offering guidance on navigating Trinity as a first-generation college student and sharing insights on academic and social transition.',
          'Contributed to panel discussions for a cohort of 50 incoming students, speaking to the first-gen experience, and collaborated with a team of 14 mentors to coordinate and execute programming that built community and eased the transition to college.',
        ],
      },
    ],
  },
  {
    id: 'l2023',
    year: '2023',
    entries: [
      {
        org: 'Prep for Prep',
        meta: 'Summer Advisor / Teaching Assistant · New York, NY · Jun – Aug 2023',
        bullets: [
          'Delivered targeted instruction in Physics 1, using interactive and differentiated teaching strategies to support the comprehension of 2D kinematics for a cohort of 33 middle school students.',
          'Mentored 76 rising 7th and 8th graders, providing academic guidance and personalized strategies to help them navigate the transition to competitive boarding schools, with a focus on time management, goal-setting, and self-advocacy.',
        ],
      },
    ],
  },
]

// Ongoing campus roles — rendered as a plain list, not bullet points.
const organizations = [
  { org: 'Trinity College Entrepreneurship Club', role: 'VP of Public Relations' },
  { org: 'Men of Color Alliance', role: 'Community Outreach Chair' },
  { org: 'Trinity College Chapel Singers', role: 'Secretary' },
  { org: 'Trinity College Accidentals', role: 'Business Manager' },
]

// Studio — films & experiments. No case studies; each cell links out to YouTube.
// `ratio` shapes the placeholder until real stills / YouTube covers land.
const studio = [
  {
    id: 'squirrel',
    title: 'Squirrel Documentary',
    season: 'Spring',
    year: '2026',
    ratio: '16 / 9',
    url: 'https://www.youtube.com/',
  },
  {
    id: 'night-drive',
    title: 'Night Drive',
    season: 'Fall',
    year: '2025',
    ratio: '3 / 4',
    url: 'https://www.youtube.com/',
  },
  {
    id: 'blue-hour',
    title: 'Blue Hour',
    season: 'Summer',
    year: '2025',
    ratio: '4 / 3',
    url: 'https://www.youtube.com/',
  },
  {
    id: 'static',
    title: 'Static',
    season: 'Winter',
    year: '2024',
    ratio: '1 / 1',
    url: 'https://www.youtube.com/',
  },
  {
    id: 'rehearsal',
    title: 'Rehearsal',
    season: 'Spring',
    year: '2024',
    ratio: '16 / 10',
    url: 'https://www.youtube.com/',
  },
  {
    id: 'hallway',
    title: 'Hallway',
    season: 'Fall',
    year: '2023',
    ratio: '2 / 3',
    url: 'https://www.youtube.com/',
  },
]

// Masonry index of shipped work. Each card links through to a case study at
// #/projects/<slug>. `ratio` shapes the placeholder until real screenshots land.
// Cards grouped in the same inner array stay stacked together in one column.
const projectGroups = [
  [{ slug: 'traypal', title: 'TrayPal', type: 'Full-Stack', year: '2025', ratio: '4 / 3' }],
  [{ slug: 'pagemind', title: 'PageMind', type: 'AI · Full-Stack', year: '2025', ratio: '3 / 4' }],
  [
    { slug: 'project-atlas', title: 'Project Atlas', type: 'Web', year: '2025', ratio: '1 / 1' },
    { slug: 'shellycli', title: 'ShellyCLI', type: 'CLI Tool', year: '2024', ratio: '16 / 9' },
  ],
  [{ slug: 'project-ember', title: 'Project Ember', type: 'Web', year: '2023', ratio: '3 / 2' }],
]

// Rail years + per-year anchor slugs, derived from reading order.
const projectsOrdered = projectGroups.flat()
const projYears = []
const yearFirstSlug = {}
for (const item of projectsOrdered) {
  if (!(item.year in yearFirstSlug)) {
    yearFirstSlug[item.year] = item.slug
    projYears.push({ id: `yp${item.year}`, year: item.year })
  }
}

function Home() {
  const [index, setIndex] = useState(0)
  const [activeYear, setActiveYear] = useState(experience[0].id)
  const [activeProjYear, setActiveProjYear] = useState(projYears[0].id)
  const [activeLeadYear, setActiveLeadYear] = useState(leadership[0].id)
  const [projCols, setProjCols] = useState(getProjCols)
  const indexRef = useRef(0)
  const animatingRef = useRef(false)
  // per-section internal scroll containers (only sections that overflow register one)
  const scrollRefs = useRef([])

  const go = useCallback((target) => {
    const clamped = Math.max(0, Math.min(sections.length - 1, target))
    if (clamped === indexRef.current || animatingRef.current) return
    const direction = clamped > indexRef.current ? 1 : -1
    animatingRef.current = true
    indexRef.current = clamped
    setIndex(clamped)
    // land at the natural edge of the incoming section's internal scroll
    const sc = scrollRefs.current[clamped]
    if (sc) sc.scrollTop = direction > 0 ? 0 : sc.scrollHeight
  }, [])

  const handleTransitionEnd = (e) => {
    if (e.propertyName !== 'transform') return
    window.setTimeout(() => {
      animatingRef.current = false
    }, 120)
  }

  useEffect(() => {
    const canScrollInternally = (dir) => {
      const sc = scrollRefs.current[indexRef.current]
      if (!sc) return false
      const atTop = sc.scrollTop <= 0
      const atBottom = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 1
      return (dir > 0 && !atBottom) || (dir < 0 && !atTop)
    }

    const onWheel = (e) => {
      const dir = e.deltaY > 0 ? 1 : -1
      // let the section scroll its own content until it hits an edge
      if (canScrollInternally(dir)) return
      e.preventDefault()
      if (animatingRef.current || Math.abs(e.deltaY) < 5) return
      go(indexRef.current + dir)
    }

    let touchStartY = null
    let startAtTop = true
    let startAtBottom = true
    const onTouchStart = (e) => {
      touchStartY = e.touches[0].clientY
      const sc = scrollRefs.current[indexRef.current]
      if (sc) {
        startAtTop = sc.scrollTop <= 0
        startAtBottom = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 1
      } else {
        startAtTop = true
        startAtBottom = true
      }
    }
    const onTouchMove = (e) => {
      // block native page bounce only when the section can't scroll internally
      if (!scrollRefs.current[indexRef.current]) e.preventDefault()
    }
    const onTouchEnd = (e) => {
      if (touchStartY === null || animatingRef.current) return
      const delta = touchStartY - e.changedTouches[0].clientY
      if (Math.abs(delta) > 40) {
        if (delta > 0 && startAtBottom) go(indexRef.current + 1)
        else if (delta < 0 && startAtTop) go(indexRef.current - 1)
      }
      touchStartY = null
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('touchstart', onTouchStart, { passive: false })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('touchend', onTouchEnd, { passive: false })

    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
    }
  }, [go])

  useEffect(() => {
    const onResize = () => setProjCols(getProjCols())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const handleNavClick = (e, id) => {
    e.preventDefault()
    go(sections.findIndex((s) => s.id === id))
  }

  const jumpToYear = (e, id, setActive) => {
    e.preventDefault()
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setActive(id)
  }

  const makeScrollSpy = (groups, setActive) => (e) => {
    const container = e.currentTarget
    const cTop = container.getBoundingClientRect().top
    let current = groups[0].id
    for (const group of groups) {
      const el = document.getElementById(group.id)
      if (el && el.getBoundingClientRect().top - cTop <= 120) current = group.id
    }
    setActive(current)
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
              onClick={(e) => handleNavClick(e, item.id)}
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>

      {/* FULL-PAGE SCROLLER */}
      <div className="viewport">
        <div
          className="sections"
          style={{ transform: `translateY(-${index * 100}vh)` }}
          onTransitionEnd={handleTransitionEnd}
        >
          {/* HERO */}
          <section className="section hero" id="hero">
            <div className="tagline-row">
              <p className="tagline">
                Software engineer and filmmaker.
                <br />
                Building at the intersection of engineering, story, and design.
              </p>
              <p className="tagline-links">
                <a
                  href="https://github.com/weambrossi"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub
                </a>
                ,{' '}
                <a
                  href="http://www.linkedin.com/in/walter-ambrossi-101877244"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  LinkedIn
                </a>
                , <a href="mailto:your-email@example.com">Email</a>
              </p>
            </div>
            <h1 className="wordmark">Walter Ambrossi</h1>
          </section>

          {/* EXPERIENCE — sticky left rail + internally scrolling job cards */}
          <section className="section experience" id="experience">
            <div
              className="section-scroll"
              ref={(el) => (scrollRefs.current[1] = el)}
              onScroll={makeScrollSpy(experience, setActiveYear)}
            >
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
                          onClick={(e) => jumpToYear(e, group.id, setActiveYear)}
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
                      {group.entries.map((card, i) => (
                        <article className="exp-card" key={i}>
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
            </div>
          </section>

          {/* PROJECTS — masonry index; each card links to a case study */}
          <section className="section projects" id="projects">
            <div
              className="section-scroll"
              ref={(el) => (scrollRefs.current[2] = el)}
              onScroll={makeScrollSpy(projYears, setActiveProjYear)}
            >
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
                          onClick={(e) => jumpToYear(e, group.id, setActiveProjYear)}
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
                            <div
                              className="proj-image"
                              style={{ aspectRatio: p.ratio }}
                            />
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
            </div>
          </section>

          {/* LEADERSHIP — same rail + internally scrolling cards as experience */}
          <section className="section leadership" id="leadership">
            <div
              className="section-scroll"
              ref={(el) => (scrollRefs.current[3] = el)}
              onScroll={makeScrollSpy(leadership, setActiveLeadYear)}
            >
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
                          onClick={(e) => jumpToYear(e, group.id, setActiveLeadYear)}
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
                      {group.entries.map((card, i) => (
                        <article className="exp-card" key={i}>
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
                          <li key={o.org}>
                            <span className="role-org">{o.org}</span>
                            <span className="role-title">, {o.role}</span>
                          </li>
                        ))}
                      </ul>
                    </article>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* STUDIO — full-bleed masonry, no rail; cells link out to YouTube */}
          <section className="section studio" id="studio">
            <div
              className="section-scroll"
              ref={(el) => (scrollRefs.current[4] = el)}
            >
              <div className="studio-layout">
                <div className="studio-masonry">
                  {studio.map((item) => (
                    <a
                      className="studio-card"
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      key={item.id}
                    >
                      <div
                        className="studio-thumb"
                        style={{ aspectRatio: item.ratio }}
                      />
                      <p className="studio-caption">
                        <span className="studio-title">{item.title}</span>
                        <span className="studio-date">{`, ${item.season} ${item.year}`}</span>
                      </p>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* PLACEHOLDER SECTIONS */}
          {sections.slice(5).map((s, i) => (
            <section className="section placeholder" id={s.id} key={s.id}>
              <span className="section-index">{String(i + 5).padStart(2, '0')}</span>
              <h2 className="section-label">{s.label}</h2>
            </section>
          ))}
        </div>
      </div>
    </>
  )
}

export default Home
