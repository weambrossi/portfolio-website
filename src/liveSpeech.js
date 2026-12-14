// Live words while a visitor speaks (spec §23). The browser's own speech recognition writes a
// preview into the input; the recording sent to /api/voice still decides what was asked.
// Anything that goes wrong here is silent: the recording carries on without a preview.

// The recognizer to use, or null for no preview. Phones are skipped: iOS and Android can hand the
// microphone to the recognizer and leave the recording silent, and the recording matters more.
export function recognizerFor(win) {
  if (!win || win.matchMedia?.('(pointer: coarse)').matches) return null
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null
}

// Final and interim results, in order, as one line of text.
export function textOf(results) {
  return Array.from(results, (r) => r[0]?.transcript ?? '').join(' ').replace(/\s+/g, ' ').trim()
}

// Starts listening and calls onText with everything heard so far. Returns a function that ends it;
// after that onText is never called, so a late result cannot refill a cleared input.
export function startLiveSpeech(Recognizer, onText, lang = 'en-US') {
  if (!Recognizer) return () => {}
  let live = true
  let recognizer
  try {
    recognizer = new Recognizer()
    recognizer.continuous = true
    recognizer.interimResults = true
    recognizer.lang = lang
    recognizer.onresult = (e) => {
      const text = textOf(e.results)
      if (live && text) onText(text)
    }
    recognizer.onerror = () => {} // no network, no permission, no speech: no preview
    recognizer.start()
  } catch {
    live = false
  }
  return () => {
    live = false
    try { recognizer?.abort() } catch { /* already ended */ }
  }
}
