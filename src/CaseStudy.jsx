// Case-study detail page — blog-style breakdown driven by `study` in projects.js.
// See docs/design-spec-projects.md → "Case-Study Page Layout" / "Navigation".
import { projectsOrdered } from './projects.js'

const templateBlocks = ['Problem', 'Stack', 'Role', 'Outcome', 'Links']

// A row of screenshots side by side, with an optional gray caption.
function Figure({ images, caption, className = '' }) {
  return (
    <figure className={`cs-figure ${className}`}>
      <div className="cs-figure-row" style={{ '--cols': images.length }}>
        {images.map((img) => (
          <img key={img.src} src={img.src} alt={img.alt} loading="lazy" />
        ))}
      </div>
      {caption && <figcaption className="cs-caption">{caption}</figcaption>}
    </figure>
  )
}

function CaseStudy({ slug }) {
  // Prev/next skips cards that link out instead of having a page here.
  const pages = projectsOrdered.filter((p) => !p.href?.startsWith('http'))
  const index = pages.findIndex((p) => p.slug === slug)
  const project = pages[index]
  const prev = index < 0 ? undefined : pages[index - 1]
  const next = index < 0 ? undefined : pages[index + 1]
  const study = project?.study

  return (
    <div className="cs-page">
      {/* Top-left back link */}
      <a className="cs-back" href="#projects">
        ← Projects
      </a>

      <article className="cs-article">
        {/* Header — display serif title + gray meta line */}
        <header className="cs-header">
          <h1 className="cs-title">{project?.title ?? 'Project not found'}</h1>
          {project && (
            <p className="cs-meta">
              {[project.type, project.role, project.year].filter(Boolean).join(' · ')}
            </p>
          )}
          {study?.lede && <p className="cs-lede">{study.lede}</p>}
        </header>

        {study ? (
          <>
            <Figure
              images={study.hero}
              className={`cs-hero${study.heroWide ? ' cs-figure-wide' : ''}`}
            />

            {study.blocks.map((block, i) =>
              block.images ? (
                <Figure
                  key={i}
                  images={block.images}
                  caption={block.caption}
                  className={block.wide ? 'cs-figure-wide' : ''}
                />
              ) : (
                <section className="cs-block" key={block.heading}>
                  <h2 className="cs-block-header">{block.heading}</h2>
                  <div className="cs-block-body">
                    {block.body.map((para, j) => (
                      <p key={j}>{para}</p>
                    ))}
                  </div>
                </section>
              ),
            )}

            {study.links?.length > 0 && (
              <section className="cs-block">
                <h2 className="cs-block-header">Links</h2>
                <div className="cs-block-body cs-links">
                  {study.links.map((link) => (
                    <a key={link.href} href={link.href} target="_blank" rel="noreferrer">
                      {link.label}
                    </a>
                  ))}
                </div>
              </section>
            )}
          </>
        ) : (
          <>
            {/* Placeholder template until this project gets real content */}
            <div className="cs-lead-image" aria-hidden="true" />
            {templateBlocks.map((block) => (
              <section className="cs-block" key={block}>
                <h2 className="cs-block-header">{block}</h2>
                <div className="cs-block-body" />
              </section>
            ))}
          </>
        )}

        {/* Footer nav — prev / back / next, in index order */}
        <nav className="cs-footer-nav">
          {prev ? (
            <a className="cs-footer-prev" href={`#/projects/${prev.slug}`}>
              ← {prev.title}
            </a>
          ) : (
            <span />
          )}
          <a className="cs-footer-back" href="#projects">
            Back to projects
          </a>
          {next ? (
            <a className="cs-footer-next" href={`#/projects/${next.slug}`}>
              {next.title} →
            </a>
          ) : (
            <span />
          )}
        </nav>
      </article>
    </div>
  )
}

export default CaseStudy
