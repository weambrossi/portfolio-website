// State for the hero chat (spec §8). Pure, so it is tested without a browser.
// historyFor() picks the earlier turns sent with a follow-up (spec §9).

export const initialThread = { open: false, turns: [] }

// The last three answered turns, sent with the next question (spec §9).
export function historyFor(state) {
  return state.turns.filter((t) => t.status === 'done').slice(-3).map(({ question, answer }) => ({ question, answer }))
}

export function chatThread(state, action) {
  switch (action.type) {
    case 'ask': {
      const question = action.question.trim()
      if (!question || state.turns.some((t) => t.status === 'pending')) return state
      const id = (state.turns.at(-1)?.id ?? 0) + 1
      return { open: true, turns: [...state.turns, { id, question, status: 'pending', answer: '' }] }
    }
    case 'answered':
    case 'failed': {
      const status = action.type === 'answered' ? 'done' : 'error'
      const answer = action.type === 'answered' ? action.answer : action.message
      const sources = action.type === 'answered' && Array.isArray(action.sources) ? action.sources : []
      return { ...state, turns: state.turns.map((t) => (t.id === action.id ? { ...t, status, answer, sources } : t)) }
    }
    case 'heard': {
      // Voice (spec §13): the transcript replaces the placeholder, so the visitor sees what was heard.
      const question = action.question?.trim() || '(nothing heard)'
      return { ...state, turns: state.turns.map((t) => (t.id === action.id ? { ...t, question } : t)) }
    }
    default:
      return state
  }
}
