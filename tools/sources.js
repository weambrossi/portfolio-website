// The reply contract (spec §15): the model answers with {"answer", "sources"}, and our code decides
// what to believe. Parsing is defensive, ids the profile does not have are dropped, and anything
// that is not usable JSON becomes a plain answer with no sources. The page never sees a model-made id.

const MAX_SOURCES = 3

// Where on the page each kind of entry lives: its own anchor (`#<id>`), or a project's case study.
// Facts, not-yet entries, skills and learning goals are citable but have no place to scroll to, so
// their href is null and the page shows them as plain text.
const anchor = (e) => `#${e.id}`
// A film's video (spec §18): taken from the profile, only if it is an https URL, never from the model.
const video = (e) => (typeof e.url === 'string' && /^https:\/\//.test(e.url) ? e.url : null)
const SECTIONS = {
  experience: (e) => ({ label: `${e.org}, ${e.meta}`, href: anchor(e) }),
  leadership: (e) => ({ label: e.org, href: anchor(e) }),
  organizations: (e) => ({ label: e.org, href: anchor(e) }),
  projects: (e) => ({ label: e.title, href: e.caseStudy ?? anchor(e) }),
  studio: (e) => ({ label: e.title, href: anchor(e), watch: video(e) }),
  facts: (e) => ({ label: e.q, href: null }),
  notYet: (e) => ({ label: e.skill, href: null }),
  skills: (e) => ({ label: e.name, href: null }),
  learningGoals: (e) => ({ label: e.goal, href: null }),
}

export function indexProfile(profile) {
  const index = {}
  for (const [section, describe] of Object.entries(SECTIONS)) {
    for (const entry of profile[section] ?? []) if (entry.id) index[entry.id] = describe(entry)
  }
  return index
}

export function parseReply(text, index) {
  const raw = String(text ?? '').trim()
  if (!raw) return { answer: '', sources: [] }
  const obj = firstJsonObject(raw)
  if (!obj || typeof obj.answer !== 'string' || !obj.answer.trim()) return { answer: raw, sources: [] }
  const seen = new Set()
  const sources = []
  for (const id of Array.isArray(obj.sources) ? obj.sources : []) {
    if (typeof id !== 'string' || seen.has(id) || !Object.hasOwn(index, id)) continue
    seen.add(id)
    sources.push({ id, ...index[id] })
    if (sources.length === MAX_SOURCES) break
  }
  return { answer: obj.answer.trim(), sources }
}

// The first {...} that parses, so a fence or a sentence around the JSON does not matter.
function firstJsonObject(text) {
  for (let start = text.indexOf('{'); start !== -1; start = text.indexOf('{', start + 1)) {
    for (let end = text.lastIndexOf('}'); end > start; end = text.lastIndexOf('}', end - 1)) {
      try {
        const v = JSON.parse(text.slice(start, end + 1))
        if (v && typeof v === 'object' && !Array.isArray(v)) return v
      } catch { /* try a shorter slice */ }
    }
  }
  return null
}
