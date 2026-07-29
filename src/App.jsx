import { useCallback, useEffect, useRef, useState } from 'react'

const sections = [
  { id: 'hero', label: null },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'mentorships', label: 'Mentorships' },
  { id: 'studio', label: 'Studio' },
  { id: 'contact', label: 'Contact' },
]

const navItems = sections.filter((s) => s.label)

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

function App() {
  const [index, setIndex] = useState(0)
  const [activeYear, setActiveYear] = useState(experience[0].id)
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

  const handleNavClick = (e, id) => {
    e.preventDefault()
    go(sections.findIndex((s) => s.id === id))
  }

  const jumpToYear = (e, id) => {
    e.preventDefault()
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setActiveYear(id)
  }

  const handleExpScroll = (e) => {
    const container = e.currentTarget
    const cTop = container.getBoundingClientRect().top
    let current = experience[0].id
    for (const group of experience) {
      const el = document.getElementById(group.id)
      if (el && el.getBoundingClientRect().top - cTop <= 120) current = group.id
    }
    setActiveYear(current)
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
              onScroll={handleExpScroll}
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
                          onClick={(e) => jumpToYear(e, group.id)}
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

          {/* PLACEHOLDER SECTIONS */}
          {sections.slice(2).map((s, i) => (
            <section className="section placeholder" id={s.id} key={s.id}>
              <span className="section-index">{String(i + 2).padStart(2, '0')}</span>
              <h2 className="section-label">{s.label}</h2>
            </section>
          ))}
        </div>
      </div>
    </>
  )
}

export default App
