import { useEffect, useReducer, useRef, useState } from 'react'
import { chatThread, historyFor, initialThread } from './chatThread.js'
import { linkCompanies } from './linkCompanies.js'
import { linkFilms } from './linkFilms.js'
import { recognizerFor, startLiveSpeech } from './liveSpeech.js'

// "Ask about me" in the hero (spec §8). Before the first question it is a bare input with a
// blinking caret. After it, the hero fades to white: the question stays exactly where it was
// typed, the answer fades in below, and a quieter input under the answer takes follow-ups.
// A mic button asks by voice (spec §13): the transcript becomes the question, and the answer is spoken.
// Each question carries the visit's last three answered turns, so follow-ups resolve (spec §9).
export default function HeroChat({ onOpen }) {
  const [thread, dispatch] = useReducer(chatThread, initialThread)
  const [value, setValue] = useState('')
  const [focused, setFocused] = useState(false)
  const inputRef = useRef(null) // whichever input is on screen: the hero one, then the follow-up
  const threadRef = useRef(null)
  const stopRecordingRef = useRef(null) // set while the mic is recording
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
    // Enter while recording means "done talking": send the recording, not the live preview (spec §23).
    if (stopRecordingRef.current) return stopRecordingRef.current()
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
      if (res.ok && data.answer) dispatch({ type: 'answered', id, answer: data.answer, sources: data.sources })
      else dispatch({ type: 'failed', id, message: data.error ?? 'Something went wrong. Try again.' })
    } catch {
      dispatch({ type: 'failed', id, message: "I couldn't reach the chatbot. Check your connection and try again." })
    }
  }

  // Voice (spec §13): the page sends the recording, with the same recent turns as a typed question,
  // to our server, never to the model provider.
  const askByVoice = async (blob) => {
    if (pending) return
    const id = (thread.turns.at(-1)?.id ?? 0) + 1
    const form = new FormData() // the browser writes the multipart Content-Type itself
    form.append('audio', blob, 'question')
    form.append('history', JSON.stringify(historyFor(thread))) // so a spoken follow-up resolves (spec §9)
    dispatch({ type: 'ask', question: '…' })
    setValue('')
    try {
      const res = await fetch('/api/voice', { method: 'POST', body: form })
      const data = await res.json().catch(() => ({}))
      if (typeof data.transcript === 'string') dispatch({ type: 'heard', id, question: data.transcript })
      if (res.ok && data.answer && data.transcript) {
        dispatch({ type: 'answered', id, answer: data.answer, sources: data.sources })
        if (data.audio_b64) new Audio(`data:${data.audio_type ?? 'audio/mpeg'};base64,${data.audio_b64}`).play().catch(() => {})
      } else { // also when nothing was heard, so that turn never becomes history
        dispatch({ type: 'failed', id, message: data.error ?? data.answer ?? 'Something went wrong. Try again.' })
      }
    } catch {
      dispatch({ type: 'failed', id, message: "I couldn't reach the chatbot. Check your connection and try again." })
    }
  }

  // Live words (spec §23): a preview in the input, kept scrolled to the newest word.
  const showLive = (text) => {
    setValue(text)
    requestAnimationFrame(() => {
      const input = inputRef.current
      if (input) input.scrollLeft = input.scrollWidth
    })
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
          <VoiceControls onAudio={askByVoice} onLive={showLive} stopRef={stopRecordingRef} disabled={pending} />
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
            <VoiceControls onAudio={askByVoice} onLive={showLive} stopRef={stopRecordingRef} disabled={pending} />
          </form>
        </div>
      )}
    </div>
  )
}

// Smooth, unless the visitor asked for less motion. A modified click keeps the browser's behavior.
function scrollToEntry(e, id) {
  const el = document.getElementById(id)
  if (!el || e.metaKey || e.ctrlKey || e.shiftKey) return
  e.preventDefault()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
}

function Answer({ turn }) {
  if (turn.status === 'pending') return <p className="hero-chat-answer is-quiet">Thinking…</p>
  // Spec §18: a cited film's title links to its video; the URL is the profile's, never the model's.
  const { parts: filmParts, extra } = linkFilms(turn.answer, turn.status === 'error' ? [] : turn.sources)
  // Spec §24: a company's name scrolls to its Experience entry.
  const parts = turn.status === 'error' ? filmParts : linkCompanies(filmParts, turn.sources)
  return (
    <>
      <p className={`hero-chat-answer${turn.status === 'error' ? ' is-quiet' : ''}`}>
        {parts.map((p, i) =>
          p.href ? (
            <a key={i} className="hero-chat-watch" href={p.href} target="_blank" rel="noopener noreferrer">{p.text}</a>
          ) : p.anchor ? (
            <a key={i} className="hero-chat-watch" href={`#${p.anchor}`} onClick={(e) => scrollToEntry(e, p.anchor)}>{p.text}</a>
          ) : (
            <span key={i}>{p.text}</span>
          ),
        )}
        {extra.map((f) => (
          <span key={f.href}>
            {' '}
            <a className="hero-chat-watch" href={f.href} target="_blank" rel="noopener noreferrer">Watch {f.label}</a>
          </span>
        ))}
      </p>
      {turn.sources?.length > 0 && (
        // Where on the site the answer came from (spec §15). Entries with no place on the page are plain text.
        <p className="hero-chat-sources">
          <span>From the site: </span>
          {turn.sources.map((s, i) => (
            <span key={s.id}>
              {i > 0 && ', '}
              {s.href ? <a href={s.href}>{s.label}</a> : s.label}
            </span>
          ))}
        </p>
      )}
    </>
  )
}

const MAX_RECORDING_MS = 60_000 // spec §13: a held button can't run up a bill; the server caps bytes too

// Press to record, press again to send (stops itself at 60 s). If the microphone is declined, a
// short note points back to typing.
function VoiceControls({ onAudio, onLive, stopRef, disabled }) {
  const [recording, setRecording] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const recorderRef = useRef(null)
  const timerRef = useRef(null)
  const endLiveRef = useRef(null)
  const supported = typeof window !== 'undefined' && 'MediaRecorder' in window && navigator.mediaDevices?.getUserMedia

  useEffect(() => () => {
    clearTimeout(timerRef.current)
    endLiveRef.current?.()
  }, [])

  const stop = () => {
    clearTimeout(timerRef.current)
    endLiveRef.current?.()
    stopRef.current = null
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
    setRecording(false)
  }

  const start = async () => {
    setBlocked(false)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      // Chrome and Firefox record webm/opus; Safari records mp4 (AAC). The server maps both.
      const mimeType = ['audio/webm', 'audio/mp4'].find((t) => MediaRecorder.isTypeSupported(t))
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      const chunks = []
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data)
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const type = (recorder.mimeType || mimeType || 'audio/webm').split(';')[0]
        if (chunks.length) onAudio(new Blob(chunks, { type }))
      }
      recorderRef.current = recorder
      recorder.start()
      setRecording(true)
      stopRef.current = stop
      endLiveRef.current = startLiveSpeech(recognizerFor(window), onLive)
      timerRef.current = setTimeout(stop, MAX_RECORDING_MS)
    } catch {
      setBlocked(true) // microphone declined or unavailable
    }
  }

  return (
    <span className="hero-chat-voice">
      {supported && (
        <button
          type="button"
          id="voice-mic"
          className={`hero-chat-mic${recording ? ' is-recording' : ''}`}
          onClick={recording ? stop : start}
          disabled={disabled && !recording}
          aria-pressed={recording}
          aria-label={recording ? 'Stop recording and ask' : 'Ask by voice'}
          title={recording ? 'Stop and ask' : 'Ask by voice'}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
            <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      )}
      {blocked && <span className="hero-chat-mic-note" role="status">Microphone unavailable. Type your question instead.</span>}
    </span>
  )
}
