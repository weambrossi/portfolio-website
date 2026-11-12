// The claim check: plain code comparing the answer with what the tools actually returned.
// It catches specific, checkable claims (SHAs, dates, quoted messages, a repo that was not found,
// commit talk with no lookup). It cannot read meaning, so an invented paraphrase gets through;
// see tools/CHECKS.md, "What the check cannot catch".

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const NEGATION = /\b(nothing|never|ha[sd] no|have no|couldn'?t|could not|can'?t|cannot|no public|not found|doesn'?t|does not|don'?t|isn'?t|is not|wasn'?t|was not|there is no|there's no|unable|no such|not exist|no repo|no record|not on github|not available|unavailable)\b/i
const COMMIT_TALK = /\b(commit(?:ted|s)?|pushed|pushing)\b/i

// allowedText: other sources the answer may quote or date from (the question, the profile, today's
// date), so repeating them isn't flagged as an invented commit.
export function checkAnswer(answer, trace, allowedText = '') {
  const results = trace.filter((t) => t.tool === 'recent_commits').map((t) => t.result ?? {})
  const commits = results.filter((r) => r.found).flatMap((r) => r.commits ?? [])
  const shas = commits.map((c) => c.sha.toLowerCase())
  const dates = new Set(commits.map((c) => c.date))
  const monthDays = new Set(commits.map((c) => monthDay(Number(c.date.slice(5, 7)) - 1, Number(c.date.slice(8, 10)))))
  const messages = commits.map((c) => c.message.toLowerCase())
  const notFound = results.filter((r) => r.found === false).map((r) => r.repo.split('/').pop().toLowerCase())
  const anySuccess = results.some((r) => r.found)
  // Quotes and dates may also come from the question, the profile, or anything a tool returned
  // (a repo name, the list of public repos): eval run 1 flagged those as invented.
  const allowed = (allowedText + ' ' + JSON.stringify(results)).toLowerCase()
  // "November 10" may name a date the allowed text gives as 2026-11-10 (eval run 2: yesterday).
  for (const [d] of allowedText.matchAll(/\b\d{4}-\d{2}-\d{2}\b/g)) monthDays.add(monthDay(Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10))))
  const unsupported = []

  for (const [sha] of answer.matchAll(/\b[0-9a-f]{7,40}\b/gi)) {
    if (!/[a-f]/i.test(sha) || !/\d/.test(sha)) continue // a plain number or word, not a SHA
    const s = sha.toLowerCase()
    if (!shas.some((k) => k.startsWith(s) || s.startsWith(k))) unsupported.push(`SHA ${sha} was not returned by any tool`)
  }

  for (const [d] of answer.matchAll(/\b\d{4}-\d{2}-\d{2}\b/g)) {
    if (!dates.has(d) && !allowed.includes(d)) unsupported.push(`date ${d} was not returned by any tool`)
  }
  for (const m of answer.matchAll(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b/g)) {
    const idx = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase())
    if (!monthDays.has(monthDay(idx, Number(m[2])))) unsupported.push(`date "${m[0]}" was not returned by any tool`)
  }

  for (const m of answer.matchAll(/"([^"]{4,})"|“([^”]{4,})”/g)) {
    const phrase = (m[1] ?? m[2]).toLowerCase().replace(/[.,;:!?]+$/, '').trim()
    const inCommit = messages.some((msg) => msg.includes(phrase) || phrase.includes(msg))
    if (!inCommit && !allowed.includes(phrase)) unsupported.push(`quote "${m[1] ?? m[2]}" is not in any returned commit message`)
  }

  for (const sentence of answer.split(/(?<=[.!?])\s+/)) {
    const low = sentence.toLowerCase()
    for (const repo of notFound) {
      if (low.includes(repo) && !NEGATION.test(sentence)) {
        unsupported.push(`repository ${repo} was not found, but the answer describes it: "${sentence.trim()}"`)
      }
    }
    if (!anySuccess && COMMIT_TALK.test(sentence) && !NEGATION.test(sentence)) {
      unsupported.push(`commit activity mentioned but no recent_commits result succeeded: "${sentence.trim()}"`)
    }
  }

  return { supported: unsupported.length === 0, unsupported }
}

const monthDay = (monthIdx, day) => `${monthIdx}-${day}`
