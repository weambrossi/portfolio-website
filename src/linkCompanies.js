// Spec §24: company names in an answer become links to their Experience entry on the page. The names
// and anchors come from `profile.experience`; nothing here is read from the model but the text.
// Takes the [{text, href?}] parts linkFilms returns and splits the plain ones; a company part is
// {text, anchor}, where `anchor` is the entry's id. Joined, the parts still equal the answer.
import profile from './profile.json' with { type: 'json' }

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// How an answer may name each employer: the profile's name, or a shorter form. A short form must not
// run on into a longer name ("Trinity College Chapel Singers" is not the teaching job).
const SHORT = { 'JPMorgan Chase': ['JPMorgan'], 'Trinity College, Dept. of Computer Science': ['Trinity College'] }
const pattern = (org) =>
  new RegExp([`\\b${escape(org)}`, ...(SHORT[org] ?? []).map((n) => `\\b${escape(n)}\\b(?!\\s+[A-Z])`)].join('|'))

// Trinity is also his school, so its name only means the job when the answer is about teaching.
const isSchool = (org) => org.startsWith('Trinity College')
const TEACHING = /\bTA\b|teaching assistant/i

export function linkCompanies(parts, sources, experience = profile.experience) {
  const cited = new Set((sources ?? []).map((s) => s?.id))
  const text = parts.map((p) => p.text).join('')
  let out = parts
  for (const org of new Set(experience.map((e) => e.org))) {
    const entries = experience.filter((e) => e.org === org)
    const citedEntry = entries.find((e) => cited.has(e.id))
    if (isSchool(org) && !citedEntry && !TEACHING.test(text)) continue
    // Two stints at one company: the cited one, else the newest (the profile lists newest first).
    out = linkFirst(out, pattern(org), (citedEntry ?? entries[0]).id)
  }
  return out
}

function linkFirst(parts, re, anchor) {
  for (const [i, part] of parts.entries()) {
    const m = part.href || part.anchor ? null : re.exec(part.text)
    if (!m) continue
    const end = m.index + m[0].length
    const split = [{ text: part.text.slice(0, m.index) }, { text: m[0], anchor }, { text: part.text.slice(end) }]
    return [...parts.slice(0, i), ...split.filter((p) => p.text), ...parts.slice(i + 1)]
  }
  return parts
}
