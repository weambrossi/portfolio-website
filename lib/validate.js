// Turns a raw model reply into the {answer, sources, kind} the page trusts.
// Pure functions, no network, so every failure path is unit-tested.
import { KINDS } from './prompt.js'

export const FALLBACK = "I couldn't answer that reliably. Try rephrasing, or email Ethan."
export const NOT_FOUND = "Ethan's site doesn't cover that, so I won't guess."

// First {...} block in the reply (handles code fences and prose around it),
// parsed as JSON. Returns null when nothing parses.
export function parseReply(text) {
  if (typeof text !== 'string') return null
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end <= start) return null
  try {
    return JSON.parse(text.slice(start, end + 1))
  } catch {
    return null
  }
}

const declined = (answer) => ({ answer, sources: [], kind: 'declined' })

// Enforces the grounding rules the model can't be trusted to follow alone:
// known kind, only real ids, and no uncited claim.
export function checkReply(reply, ids) {
  if (!reply || typeof reply.answer !== 'string' || !reply.answer.trim() || !KINDS.includes(reply.kind)) {
    return { ...declined(FALLBACK), problem: 'malformed' }
  }
  const answer = reply.answer.trim()
  if (reply.kind === 'declined') return declined(answer)

  const sources = (Array.isArray(reply.sources) ? reply.sources : []).filter(
    (id, i, all) => typeof id === 'string' && ids.has(id) && all.indexOf(id) === i,
  )
  const dropped = (reply.sources?.length ?? 0) - sources.length

  // A claim with nothing to point at is treated as a fabrication.
  if (sources.length === 0) return { ...declined(NOT_FOUND), problem: 'uncited' }

  return { answer, sources, kind: reply.kind, ...(dropped > 0 && { problem: 'dropped-ids' }) }
}
