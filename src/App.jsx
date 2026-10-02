import { useEffect, useState } from 'react'
import Home from './Home.jsx'
import CaseStudy from './CaseStudy.jsx'

// Lightweight hash router (no dependency): case studies live at
// #/projects/<slug>; everything else renders the homepage scroller.
function App() {
  const [hash, setHash] = useState(() => window.location.hash)

  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash)
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const caseStudyMatch = hash.match(/^#\/projects\/([^/]+)$/)
  if (caseStudyMatch) {
    const slug = decodeURIComponent(caseStudyMatch[1])
    // Keyed so prev/next mounts a fresh page scrolled to the top.
    return <CaseStudy key={slug} slug={slug} />
  }

  return <Home />
}

export default App
