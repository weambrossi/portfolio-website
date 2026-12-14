# Week 7 checks: the spoken interface

Run on 2026-11-15 and 2026-11-16. Class models: transcription `openai/whisper-large-v3-turbo`, comparison
`elevenlabs/scribe-v2`; chat `minimax/minimax-m3`; speech `microsoft/mai-voice-2.1-flash` /
`en-US-Harper:MAI-Voice-2.1-Flash`, comparison `elevenlabs/eleven-v4-turbo` / `george`.
Costs are from the transcription reply's `usage.cost` and the chat reply's `usage.cost`. Speech
costs are **estimated** from the catalog price per character (the reply is audio, with no usage
object). Seconds are the wall-clock time of the call.

## Transcription: the course clips (spoken by a model)

| Clip | Model | WER | Missing | Audio s | Cost | Call s |
|---|---|---|---|---|---|---|
| clip-01 (languages, web service) | whisper-large-v3-turbo | 0.000 | none | 6.38 | $0.0000212 | 0.8 |
| clip-01 | scribe-v2 | 0.000 | none | 6.38 | $0.0003899 | 1.1 |
| clip-02 (Kubernetes, bootcamp; tolerance 0.2) | whisper-large-v3-turbo | 0.000 | none | **10.0** | $0.0001111 | 0.8 |
| clip-02 | scribe-v2 | 0.125 | none | 8.062 | $0.0004927 | 0.6 |
| clip-03 (RAG, CPSC 415, chunks) | whisper-large-v3-turbo | 0.000 | none | 7.708 | $0.0000257 | 1.0 |
| clip-03 | scribe-v2 | 0.000 | none | 7.708 | $0.0004710 | 0.8 |

Totals: Whisper $0.000158, Scribe $0.001354 (about 8.6× more for these three clips).

What I noticed:
- **The October 26 result flipped on clip-02.** This time Whisper kept "bootcamp" as one word and
  Scribe split it into "boot camp" (2 edits in 16 words = 0.125, within the clip's 0.2 tolerance).
  `must_contain` still passed for Scribe because the match ignores spacing (behavior 4).
- **Whisper reported 10.0 s for an 8.062 s clip** (`afinfo` says 8.062 s) and billed
  $0.000111, which is 10 s at about $0.0000111/s, not the catalog's $0.0000033/s. The other two
  Whisper calls were billed at the catalog price. Different upstream providers or a 10-second
  minimum. That's the kind of thing only the `usage` object shows.
- **Whisper invented a word on the same clip in the browser check.** Through the page it heard
  "...with a boot camp graduate. Music" (a hallucinated "Music" in the trailing silence, as the
  course notes warned). The chatbot noticed and said it would ignore it. The checker would score
  that 3 edits in 16 = 0.188, inside clip-02's raised tolerance, so the tolerance hides it. The
  `note` in the course `expected.json` already explains why it was raised.

## Transcription: my own clips

Recorded in Voice Memos on 2026-11-16 (8.5 s and 9.0 s), converted to 16 kHz mono WAV with `afconvert`.
`voice/clips/expected.json` holds the script I read, committed (as `expected.draft.json`, commit b677922)
before either model heard the clips. I approved it, and Claude Code renamed it into place at my
direction, past the guard hook.

| Clip | Model | WER | Missing | Audio s | Cost | Call s |
|---|---|---|---|---|---|---|
| ethan-01 (answerable: internship, TrayPal) | whisper-large-v3-turbo | 0.118 | Ambrossi, TrayPal | **10.0** | $0.0001111 | 0.9 |
| ethan-01 | scribe-v2 | 0.294 | Ambrossi, 2026, TrayPal | 8.544 | $0.0005221 | 1.2 |
| ethan-02 (not answerable: grade in CPSC 415, Kubernetes) | whisper-large-v3-turbo | 0.200 | Ambrossi | 8.961 | $0.0000298 | 0.6 |
| ethan-02 | scribe-v2 | 0.200 | Ambrossi | 8.961 | $0.0005476 | 0.7 |

**All four FAIL.** This is the real result, and the reason the checker exists. What came back:
- Whisper, ethan-01: "Where did Ethan **Ambrose** intern in the summer of 2026 and what did he build with **Treypop**?"
- Scribe, ethan-01: "Where did Ethan **Ambrosey** intern in the summer of **twenty twenty-six**, and what did he build with **Traypop**?"
- Whisper, ethan-02: "What grade did Ethan **Ambrose** get in **Computer Science** 415  And has he ever used Kubernetes?"
- Scribe, ethan-02: "What grade did Ethan **Ambrosi** get in **Computer Science** 415, and has he ever used Kubernetes?"

**Which model got my name right: neither.** Judged by the transcripts' spelling, not by listening. Whisper
wrote "Ambrose" both times. Scribe came closer ("Ambrosey", then "Ambrosi", one letter off) but never
wrote "Ambrossi". "TrayPal" is not a dictionary word, and both turned it into "Treypop"/"Traypop".
Both expanded my spoken "C-P-S-C" into "Computer Science" while keeping "415". Scribe wrote the year
as words ("twenty twenty-six"), which `must_contain` counts as a miss (behavior 4), just as the course
clip test predicts. Whisper again reported a rounded-up **10.0 s** for an 8.5 s clip and billed
$0.000111, the same pattern as course clip-02.

Lesson for the site: the transcript is shown as the question, so a visitor sees "Ambrose" and
"Trey Pop" and can retype. The profile itself is about one person, so a misheard surname doesn't
change who the answer is about. A misheard project name does, as the One turn below shows.

## The answer, spoken (two voices)

Typed answer to clip 1's question ("Where did Ethan Ambrossi intern in the summer of 2026, and what
did he build with TrayPal?"), from `answer()` on minimax-m3 ($0.001195, claim check: supported):

> Summer 2026: JPMorgan Chase as a QA Liquidity Engineer in Payments. On TrayPal, he co-founded it
> and led the iOS app in Expo/React Native; on the web side he built the bearer-auth bridge for the
> native client, content moderation, account deletion, and the meal journal.

| File | Model / voice | Chars | Bytes | Audio s | Est. cost | Call s |
|---|---|---|---|---|---|---|
| `voice/answer-mai-harper.mp3` | mai-voice-2.1-flash / en-US-Harper | 269 | 409,920 | 20.5 | $0.004035 | 0.8 |
| `voice/answer-eleven-george.mp3` | eleven-v4-turbo / george | 269 | 328,558 | 20.5 | $0.010760 | 3.5 |

ElevenLabs is 2.7× the price and took 4× as long, for the same length of speech. The generation
records (`node voice/speak.js --bill <id>`, ids `gen-tts-1794798726-5jkYdFDPlKEd8ZdCycy7` and
`gen-tts-1794798727-ANmFJVjeKojEfHUJhLWC`) still answered **404 "not found" after about five minutes**,
longer than the minute the course saw on October 26. The estimate is the number until they appear.

What each did with the hard words. This is a machine hint: each answer transcribed back with
Whisper, $0.00007 each. Not checked by ear.
- **Harper:** read "Expo/React Native" as "Expo **slash** React Native". "QA" came back as "QA".
- **George:** "QA" came back as "**Q&A**" (likely said as one blended word). "Expo/React Native" came back
  without "slash".
- Both: Whisper spelled TrayPal "TreyPal". That's the transcriber's spelling, not necessarily the voice.
- My name and the course number are not in that answer (it calls Ethan "he"), so both voices also
  spoke "Ethan Ambrossi built TrayPal and Wright, and is taking CPSC 415 at Trinity College."
  (83 chars):

| File | Model / voice | Bytes | Est. cost | Call s | Whisper heard it as |
|---|---|---|---|---|---|
| `voice/name-mai-harper.mp3` | mai-voice-2.1-flash / Harper | 149,760 | $0.001245 | 0.8 | "Ethan Ambrosi built TreyPal & Wright. and is taking CPSC **4-15-15** at Trinity College." |
| `voice/name-eleven-george.mp3` | eleven-v4-turbo / george | 108,712 | $0.003320 | 1.8 | "Ethan Ambrosi built Treypal and Wright and is taking CPSC 415 at Trinity College." |

  Both voices' "Ambrossi" came back as "Ambrosi", which is consistent with the name being said correctly and
  Whisper spelling it the common way. Harper's "CPSC 415" came back as "4-15-15", so Harper may have
  read the number oddly. George's came back clean.

**Real bills, a day later:** `gen-tts-1794798726-…` (Harper) **$0.004035** and `gen-tts-1794798727-…`
(George) **$0.01076**. Both match the per-character estimate to the cent.

## Language experiment
Not done.

## Linter
`npx eslint voice/` on the first green run: **29 errors**, all `no-undef` for `process` and `Buffer`.
The ESLint config gave Node globals only to `tools/`, `api/`, and `vite.config.js`, so `voice/` was
linted as browser code. Fixed by adding `voice/**/*.js` to the Node block (commit "Lint: voice/ is Node
code"). After that: 0 problems over the whole repo. (The course says `ruff`; this lab is in JS, so
ESLint is the linter.)

## Browser check
`python3 voice/test_browser.py` with `npm run dev -- --port 5199` up. It uploads course clip-02
through the hero's clip picker:

```
transcript: "Have you ever deployed anything with Kubernetes?  Be honest, I'm comparing you with a boot camp graduate.  Music"
answer:     "The site doesn't mention Kubernetes. Ethan deploys on managed platforms like Vercel and runs one VPS for
             TrayPal's scraper, and he has not listed any container orchestration experience. The word "Music" at the
             end of your message doesn't match a question, so I'll leave it there."
cost:       stt $0.0000268  chat $0.000488  tts $0.004185 (est.)  total $0.0047
seconds:    stt 1.2  chat 1.2  tts 0.9
browser check: all assertions passed
```

The last three assertions, all passed:
1. No request from the browser carried an `Authorization` header.
2. No request from the browser went to `openrouter`.
3. The browser called our server's `/api/voice`.

The answer is honest: it says the profile doesn't mention Kubernetes and claims nothing.

## One turn

My own clip `ethan-01.wav` was posted to `POST /api/voice` on the dev server (`npm run dev`),
the same request the hero's clip picker sends. It was an uploaded recording of my voice, not a live
microphone capture. The spoken reply is saved as `voice/one-turn-answer.mp3`.

- **Transcript:** "Where did Ethan Ambrose intern in the summer of 2026 and what did he build with Trey Pop?"
- **Answer (spoken):** "Ethan's summer 2026 internship was as a QA Liquidity Engineer on JPMorgan Chase's
  Payments team. The site does not mention anyone named Trey Pop, so I can't speak to that."
- Claim check: supported. Seconds: stt 0.7, chat 3.9, tts 1.0.

| | Model | Cost |
|---|---|---|
| Transcription | openai/whisper-large-v3-turbo | $0.0000949 |
| Chat | minimax/minimax-m3 | $0.002147 |
| Speech (est.) | mai-voice-2.1-flash / Harper | $0.002565 |
| **Total** | | **$0.004807** |

This turn is the plan's first question in practice. The transcriber turned "TrayPal" into "Trey Pop".
The chatbot answered the half it could (the internship, correctly) and refused to invent anything
about "Trey Pop", rather than guessing it meant TrayPal. Honest, but the visitor loses half the
answer. Their fix is visible: the transcript shows "Trey Pop", so they can retype. A future fix would
pass the profile's proper nouns to the transcriber as a prompt/hint. That's not in scope this week.

**About $0.005 per spoken question** (this turn $0.0048, the browser check's $0.0047). That's the number
for the hosting decision.

The browser check's turn above (clip upload, not the microphone) cost **$0.0047**: 0.6% transcription,
10% chat, 89% speech. Speech is the bill. A shorter spoken answer is the lever, not a cheaper transcriber.

**Update 2026-12-14:** the clip picker was removed from the hero. `voice/test_browser.py` now plays the clip
through a simulated microphone; the results above are from the old clip-picker version.
