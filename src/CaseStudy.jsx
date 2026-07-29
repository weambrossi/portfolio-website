// Case-study detail page — structure and headers only, no real content yet.
// See docs/design-spec-projects.md → "Case-Study Page Layout" / "Navigation".

const blocks = ['Problem', 'Stack', 'Role', 'Outcome', 'Links']

function CaseStudy() {
  return (
    <div className="cs-page">
      {/* Top-left back nav */}
      <a className="cs-back" href="#/">
        ← Projects
      </a>

      <article className="cs-article">
        {/* Header — display serif title + gray meta line */}
        <header className="cs-header">
          <h1 className="cs-title">Project Title</h1>
          <p className="cs-meta">Type · Role · Year</p>
        </header>

        {/* Lead image — hero placeholder */}
        <div className="cs-lead-image" aria-hidden="true" />

        {/* Body blocks — headers only */}
        {blocks.map((block) => (
          <section className="cs-block" key={block}>
            <h2 className="cs-block-header">{block}</h2>
            <div className="cs-block-body" />
          </section>
        ))}

        {/* Footer nav — prev / back / next */}
        <nav className="cs-footer-nav">
          <span className="cs-footer-prev">← Previous project</span>
          <a className="cs-footer-back" href="#/">
            Back to projects
          </a>
          <span className="cs-footer-next">Next project →</span>
        </nav>
      </article>
    </div>
  )
}

export default CaseStudy
