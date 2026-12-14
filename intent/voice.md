# Intent: a spoken interface for the profile chatbot

## Goal
A visitor can ask the hero chatbot a question out loud and hear the answer. The browser records
the question and sends only the audio to our server. The server transcribes it, gets the answer
from the same `answer()` function the typed path uses, speaks the answer, and sends back the
transcript, the answer text, and the audio. The transcript is model output and can be confidently
wrong in exactly the places a recruiter cares about (my name, project names, numbers). So the
program checks it in code where it can: against text a person wrote first in the eval, and in the
page by **showing the transcript** next to the answer, so the visitor can see what was heard.

## Who it is for
Recruiters and collaborators on a phone or with their hands full, who would rather ask "what did
Ethan build at JPMorgan?" than type it. It is also proof that I can wire two new request shapes
(audio in, audio out) into a grounded chatbot without breaking its rules.

## Constraints
- Same deployment, same language: JavaScript. The route is a Vercel function `api/voice.js` next
  to `api/chat.js`, and the transcriber, speaker, and checker live in `voice/`.
- **The same answer function.** The voice path calls `answer()` from `tools/answer.js`, so it gets
  the profile grounding, the `recent_commits` tool, the step cap, and the claim check for free.
  The refuse-to-fabricate rule applies to what is said aloud exactly as to what is typed.
- **Spoken answer:** at most three sentences, no markdown, no URLs. That is enforced in code
  before the speech call, not only asked of the model.
- **Key on the server only.** `OPENROUTER_API_KEY` lives in Vercel's environment and `.env.local`.
  The browser sends audio to `/api/voice` and never talks to OpenRouter.
- **Cheap and bounded.** Class models: `openai/whisper-large-v3-turbo` (per second of audio) and
  `microsoft/mai-voice-2.1-flash` (per character). The server caps what it accepts (4 MB, under
  Vercel's 4.5 MB request limit, and 60 seconds of recording in the page), and refuses unknown
  audio types with 415 before anything is billed.
- **One billed call per clip and per answer** in the eval; no model call in a no-key test.

## Not in scope
- Streaming or real-time conversation. One question, one answer.
- Storing recordings. Audio is held in memory for one request and dropped.
- ~~Voice follow-ups with history.~~ Out of scope in Week 7; added 2026-12-14 (below).
- Correcting the transcript automatically (for example fixing "Ambrosi" to "Ambrossi"). We show
  it; we don't silently rewrite it.

## Success looks like
- My own two clips (one the profile answers, one it can't) and the three course clips are
  transcribed on two models, with word error rate, missing words, audio seconds, cost, and
  seconds per call in `voice/CHECKS.md`, and I know which model got my name right.
- The checker's no-key tests cover a perfect transcript, one substitution, the empty reply,
  a name that must survive, a number read as words, and spacing and case.
- One real spoken turn through the page, with its three costs and total recorded. That total
  goes into the hosting decision.
- The browser check shows no Authorization header and no request to OpenRouter from the page.

## Open questions
- None blocking. Resolved while drafting: JavaScript instead of the example's Python (the
  portfolio and its chatbot are already JS on Vercel); voice turns carry no history this week.

Drafted with Claude Code at Ethan's request, 2026-11-15.

**Approved by:** Ethan Ambrossi, 2026-11-15

## Live words (added 2026-12-14)
Visitors should see their words appear in the text box as they speak. It is a preview: the server's
transcript still decides the question. Ethan chose this in chat on 2026-12-14, knowing that the
browser's recognition may send audio to its vendor (Chrome usually uses Google). Details: spec §23.

## Spoken follow-ups (added 2026-12-14)
A spoken "what about before that?" should be understood the way the same typed question is. The
recording is sent with the visit's last three answered turns, under the rules typed questions already
follow (spec §9): context only, never a source, never stored or logged. Requested by Ethan in chat,
2026-12-14. Details: spec §13.
