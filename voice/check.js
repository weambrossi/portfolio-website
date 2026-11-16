// Check a transcript in plain code. No model, no key (spec §12).
//
// A transcript is model output. The checks here are the ones a program can make without hearing
// the audio: how far the words drift from what a person wrote down first (word error rate),
// whether the words that must survive did (my name, project names, numbers), and whether the model
// returned anything at all.

export const DEFAULT_MAX_WER = 0.15

const WORD = /[a-z0-9']+/g

/** Lower-case words without punctuation, so "Hello, world!" and "hello world" are equal. */
export function words(text) {
  return (text ?? '').toLowerCase().replace(/[‘’]/g, "'").match(WORD) ?? []
}

/** Word error rate: edits (insert, delete, substitute) per expected word. Empty output scores 1. */
export function wer(expected, got) {
  const e = words(expected)
  const g = words(got)
  if (!e.length) return g.length ? 1 : 0
  let prev = Array.from({ length: g.length + 1 }, (_, j) => j) // Levenshtein over words; fine for sentences
  for (let i = 1; i <= e.length; i++) {
    const cur = [i]
    for (let j = 1; j <= g.length; j++) {
      cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (e[i - 1] === g[j - 1] ? 0 : 1)))
    }
    prev = cur
  }
  return prev[g.length] / e.length
}

/**
 * The verdict recorded per clip: the rate, the words that had to survive and did not, and ok only
 * when both pass. A missing transcript is a failed transcript, not a crash.
 */
export function compare(expected, got, mustContain = [], maxWer = DEFAULT_MAX_WER) {
  const heard = words(got).join('') // spacing-insensitive: "boot camp" and "CPSC415" still count
  const missing = (mustContain ?? []).filter((w) => !heard.includes(words(w).join('')))
  const rate = wer(expected, got)
  const empty = words(got).length === 0
  return { ok: rate <= maxWer && !missing.length && !empty, wer: Number(rate.toFixed(3)), missing, empty }
}
