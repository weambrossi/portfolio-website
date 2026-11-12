import { useEffect, useReducer, useRef, useState } from 'react'
import { chatThread, historyFor, initialThread } from './chatThread.js'

// "Ask about me" in the hero (spec §8). Before the first question it is a bare input with a
// blinking caret. After it, the hero fades to white: the question stays exactly where it was
// typed, the answer fades in below, and a quieter input under the answer takes follow-ups.
// Each question carries the visit's last three answered turns, so follow-ups resolve (spec §9).
export default function HeroChat({ onOpen }) {
  const [thread, dispatch] = useReducer(chatThread, initialThread)
  const [value, setValue] = useState('')
  const [focused, setFocused] = useState(false)
  const inputRef = useRef(null) // whichever input is on screen: the hero one, then the follow-up
  const threadRef = useRef(null)
  const pending = thread.turns.some((t) => t.status === 'pending')

  // Type-to-chat: focus on load, and any printable key pressed while the hero is on screen
  // (and nothing else is focused) lands in the current input.
  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true })
    const onKeyDown = (e) => {
      const input = inputRef.current
      if (!input || e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return
      const active = document.activeElement
      if (active === input) return
      if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return
      const rect = input.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > window.innerHeight) return
      input.focus({ preventScroll: true })
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    if (thread.open) onOpen?.()
  }, [thread.open, onOpen])

  // Bring the latest question to the top of the thread (so it reads from its start), and hand
  // focus to the follow-up input once an answer lands.
  useEffect(() => {
    const el = threadRef.current
    if (el) el.scrollTop = el.querySelector('.hero-chat-turn:last-of-type')?.offsetTop ?? 0
    if (thread.open && !pending) inputRef.current?.focus({ preventScroll: true })
  }, [thread.turns, thread.open, pending])

  const ask = async (e) => {
    e.preventDefault()
    const question = value.trim()
    if (!question || pending) return
    const id = (thread.turns.at(-1)?.id ?? 0) + 1
    const history = historyFor(thread) // earlier answered turns, so follow-ups resolve
    dispatch({ type: 'ask', question })
    setValue('')
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, history }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.answer) dispatch({ type: 'answered', id, answer: data.answer })
      else dispatch({ type: 'failed', id, message: data.error ?? 'Something went wrong. Try again.' })
    } catch {
      dispatch({ type: 'failed', id, message: "I couldn't reach the chatbot. Check your connection and try again." })
    }
  }

  const [first, ...rest] = thread.turns

  return (
    <div className={`hero-chat${thread.open ? ' is-open' : ''}`}>
      {first ? (
        // Same font, size, and line as the input, so the question doesn't move.
        <p className="hero-chat-question">{first.question}</p>
      ) : (
        <form className="hero-chat-form" onSubmit={ask}>
          <input
            ref={inputRef}
            className="hero-chat-input"
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="Ask about me"
            aria-label="Ask about me"
            autoComplete="off"
            spellCheck="false"
          />
          {/* Stand-in caret while idle; the native one takes over on focus */}
          {!value && !focused && <span className="hero-chat-caret" aria-hidden="true" />}
        </form>
      )}

      {thread.open && (
        <div className="hero-chat-thread" ref={threadRef}>
          <div aria-live="polite">
            <Answer turn={first} />
            {rest.map((t) => (
              <div className="hero-chat-turn" key={t.id}>
                <p className="hero-chat-followup-question">{t.question}</p>
                <Answer turn={t} />
              </div>
            ))}
          </div>
          <form className="hero-chat-form hero-chat-form--followup" onSubmit={ask}>
            <input
              ref={inputRef}
              className="hero-chat-input hero-chat-input--followup"
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Ask a follow-up"
              aria-label="Ask a follow-up question"
              autoComplete="off"
              spellCheck="false"
            />
          </form>
        </div>
      )}
    </div>
  )
}

function Answer({ turn }) {
  if (turn.status === 'pending') return <p className="hero-chat-answer is-quiet">Thinking…</p>
  return <p className={`hero-chat-answer${turn.status === 'error' ? ' is-quiet' : ''}`}>{turn.answer}</p>
}
