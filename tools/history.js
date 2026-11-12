// Follow-up context (spec §9). The history comes from the visitor's browser, so it is cleaned
// here and never trusted as evidence: it only helps the model read the new question.

export const MAX_HISTORY = 3
const MAX_Q = 500
const MAX_A = 1200

export function cleanHistory(raw) {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((t) => t && typeof t.question === 'string' && typeof t.answer === 'string')
    .map((t) => ({ question: t.question.trim(), answer: t.answer.trim() }))
    .filter((t) => t.question && t.answer && t.question.length <= MAX_Q && t.answer.length <= MAX_A)
    .slice(-MAX_HISTORY)
}
