// State for the hero chat (spec §8). Pure, so it is tested without a browser.
// Each turn is answered on its own; nothing here is sent back to the model.

export const initialThread = { open: false, turns: [] }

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
      return { ...state, turns: state.turns.map((t) => (t.id === action.id ? { ...t, status, answer } : t)) }
    }
    default:
      return state
  }
}
