# Plan

Implements [`spec.md`](spec.md). Each step is its own branch and pull request, merged before the
next starts. No code is written until this plan is approved.

## Files to create or change
| File | Purpose |
|---|---|
| `src/profile.json` | New. Single source of truth: experience, leadership, organizations, studio, projects (with four-question annotations), `facts`, `notYet`. Every citable entry has an `id`. |
| `src/projects.js` | Shrinks to a thin re-export of `profile.projects` plus the masonry grouping, so `CaseStudy.jsx` keeps working unchanged. |
| `src/Home.jsx` | Reads experience, leadership, organizations, studio from `profile.json` instead of inline arrays. Adds `id={entry.id}` to every experience/leadership/org/studio entry and project card. Hero input moves out to `HeroChat.jsx`. |
| `src/HeroChat.jsx` | New. The existing hero input plus: POST to `/api/chat`, pending state, answer panel, scroll-to-source, highlight. |
| `src/scrollToSource.js` | New. Small pure helper: given `sources` and the document, returns the first id that exists, then scrolls the `.viewport` to it (smooth, or instant under reduced motion) and adds the highlight class for 3 s. |
| `src/App.css` | Answer panel (fixed, top of screen, so it stays visible after the hero scrolls away), pending state, `.source-highlight` (outline + background, not color only). |
| `api/chat.js` | New Vercel function: validate question, build messages, call OpenRouter, parse/validate the JSON reply, drop unknown ids, downgrade uncited claims, return `{answer, sources, kind}`. |
| `api/prompt.js` | New. The grounding system prompt (spec §4) and a `buildMessages(question, profile)` function. Kept separate so it's reviewed as its own artifact. |
| `api/validate.js` | New. Pure functions `parseReply(text)` and `checkReply(reply, validIds)`; no network, so they're unit-testable. |
| `tests/validate.test.js` | New. Vitest unit tests for `validate.js` and `scrollToSource.js`. |
| `tests/profile.test.js` | New. Every `id` in `profile.json` is unique; every project has all four annotation fields non-empty; no placeholder project is in the profile; every `id` renders as a DOM element. |
| `tests/adversarial.json` | New. The ten spec questions plus at least two more, each with `expect_kind`, `must_cite` / `must_not_mention`, and `purpose`. |
| `scripts/eval.mjs` | New. Runs `adversarial.json` through `api/chat.js`'s handler against `CHAT_MODEL`, prints PASS/FAIL per case plus token usage. |
| `CHECKS.md` | New. Eval results for both models, failures kept even when unresolved, cost from OpenRouter usage. |
| `package.json` | Add `vitest` (dev) and scripts `test`, `eval`. Nothing else new. |
| `.env.example` | New. `OPENROUTER_API_KEY=` and `CHAT_MODEL=` with no values. |
| `CLAUDE.md` | Commands updated (`vercel dev`, `npm test`, `npm run eval`). |

## Order of work
1. **Profile extraction (no behavior change).** Create `profile.json` from the current inline data,
   point `Home.jsx` and `projects.js` at it, add `id`s to entries. Draft four-question annotations
   for TrayPal and Wright. *(Oct 19 milestone: "profile drafted.")*
2. **Profile tests.** `tests/profile.test.js` + Vitest.
3. **Grounding prompt + validator, offline.** `api/prompt.js`, `api/validate.js`, unit tests with
   canned model replies (valid, fenced, prose-wrapped, unknown ids, uncited claim, garbage).
4. **Chat function.** `api/chat.js` wired to OpenRouter; run locally with `vercel dev` and `curl`.
5. **Adversarial eval, first pass.** `tests/adversarial.json` + `scripts/eval.mjs`; run against
   `xiaomi/mimo-v2.6-flash` and `minimax/minimax-m3`; record in `CHECKS.md`. Fix the prompt, rerun,
   record both runs. *(Done before the frontend so the prompt is tested without UI noise.)*
6. **Hero chat + scroll-to-source.** `HeroChat.jsx`, `scrollToSource.js`, CSS.
7. **Deploy.** Key and model set in Vercel env vars, deploy, run the eval against the deployed URL
   once, check the browser never sees the key. *(Week 11 milestone, but can land earlier.)*

## Risks
| Step | What could break | Assumption | Blast radius / how I'd notice |
|---|---|---|---|
| 1 | Moving data into JSON changes what renders (typo, lost bullet, `’` vs `'`). | Copying is mechanical. | Whole site. Before/after screenshots of every section and both case studies; `npm run build` passes. |
| 1 | Adding `id`s collides with existing anchors (`y2026`, `l2026`, `yp2026`) used by the year rails. | New ids use prefixes (`exp-`, `lead-`, `project-`, `studio-`, `org-`). | Year jump-nav breaks. Click every rail year after the change. |
| 3 | The model wraps JSON in prose or code fences. | First-`{...}` extraction (Week 3) is enough. | Every answer falls back to "couldn't answer." Unit tests cover fenced/prose cases; eval shows `not JSON` count. |
| 3 | Uncited-claim downgrade is too strict: correct answers get turned into declines. | Models cite ids reliably when told the ids are required. | Bot looks unhelpful. Eval reports "declined but expected profile" separately from fabrications. |
| 4 | Plain `npm run dev` (Vite) doesn't serve `/api/*`. | `vercel dev` runs both locally. | Local dev only. If `vercel dev` misbehaves, fall back to a Vite dev-server proxy to a tiny Node runner. |
| 4 | Key leaks: committed, logged, or sent to the browser. | Key only in Vercel env / `.env.local` (gitignored). | Bill and account. `git grep -i sk-or` returns nothing; devtools network tab shows only `/api/chat` with no key. |
| 4 | Public endpoint gets spammed. | Low traffic; OpenRouter key has a hard credit limit. | Cost capped at the limit. 500-char question cap, `max_tokens` 400. |
| 5 | Cheap model fabricates on adversarial cases. | A flash model can follow eight rules over a ~6k-token profile. | Graded failure. Switch `CHAT_MODEL` to the comparison/fallback model; record why in `CHECKS.md` and `spec.md`. |
| 5 | The eval itself is flaky (same question, different answer). | Temperature 0 makes runs mostly repeatable. | Misleading results. Run each case twice; a case that flips is reported as flaky, not PASS. |
| 1 | Placeholder cards (Project Atlas, ShellyCLI, Project Ember) stay on the page but are not in the profile, so the bot can't cite them. | Decided 2026-10-06: keep them visible as "coming soon", out of the bot's knowledge. | A visitor asks about one and the bot says the site has no details. Covered by an adversarial case. |
| 6 | Scrolling the window instead of `.viewport`, or a fixed nav covering the target. | Use `el.scrollIntoView` inside `.viewport` (as the nav already does). | Scroll goes nowhere or lands under the nav. Manual check on the five Behavior questions. |
| 6 | Type-to-chat keydown handler swallows keys while the answer panel is focused. | Handler already skips when an input is focused. | Annoying, not broken. Manual check. |
| 7 | Vercel builds Vite but doesn't pick up `api/`. | Vercel detects `api/` at repo root automatically. | Deployed chat 404s. `curl` the deployed `/api/chat` right after deploy. |

## Proof
| Step | Proof | What "worked" looks like |
|---|---|---|
| 1 | `npm run build`; screenshots of each section before/after; click every year rail. | Identical pages; no console errors. |
| 2 | `npm test` | Profile tests pass; deleting a project's `learned` field makes one fail. |
| 3 | `npm test` | Validator tests pass for all six canned replies. |
| 4 | `vercel dev`, then `curl -X POST localhost:3000/api/chat -d '{"question":"Where does Ethan work?"}'` | JSON with `kind: "profile"` and `sources` containing `exp-jpmc-2026`. Empty question → 400. |
| 5 | `npm run eval` with each `CHAT_MODEL` | PASS/FAIL per case + summary + tokens, pasted into `CHECKS.md` for both models. Every fabrication case PASSes for the shipped model, or the failure is written up. |
| 6 | Manual run of spec Behavior 1–10 in the browser, plus keyboard-only and reduced-motion checks. | Scrolls to the right entry for 1–2; no scroll for 3, 5, 9, 10; answer readable by screen reader (aria-live). |
| 7 | `npm run eval` against the deployed URL; devtools network tab. | Same results as local; no key visible anywhere in the browser. |

## Subagents and parallel work
None. Each step depends on the one before (the eval needs the function, the UI needs the
function's contract), and the codebase is small enough for one session. A read-only subagent
may be used once in step 1 to diff rendered text before/after the extraction.

**Approved by:** Ethan Ambrossi, 2026-10-06

---

## Week 8

Implements the "Week 8: one tool" section of [`spec.md`](spec.md). Commits go to `main` (Week 8
working rule). No code is committed until this section is approved.

### Files
| File | Purpose |
|---|---|
| `src/profile.json` | New. What the chatbot knows: experience, leadership, organizations, the two real projects (TrayPal, Wright) with annotations, studio films, `notYet`, and the facts Ethan has written. The page keeps its inline data for now (Week 6 step 1 is still open). |
| `tools/schema.js` | The `recent_commits` schema (what the model sees) and `validate(schema, args)`, plain code that checks arguments against the same schema. |
| `tools/github.js` | `recentCommits({repo, count}, {fetch})`. Fixed owner `weambrossi`, 10 s timeout, every failure returned as a result. `fetch` is injectable so tests never touch the network. |
| `tools/registry.js` | `REGISTRY` (`name → {schema, run, sideEffect}`) and `runTool(name, argsString, registry)`. It parses, validates, refuses unknown tools, holds side effects as pending, and never throws. |
| `tools/loop.js` | `runLoop({question, client, model, registry, maxSteps})`: the loop, the trace, the cap sentence, and the cost sum. |
| `tools/check.js` | `checkAnswer(answer, trace)`: the claim check (spec behavior 9). |
| `tools/prompt.js` | The system prompt: the §4 grounding rules plus when to call the tool, and the profile. |
| `tools/openrouter.js` | `openRouterClient(key)`: a `chat({model, messages, tools, max_tokens})` wrapper over `fetch` that returns OpenRouter's JSON. It has the same interface as the test's fake client. |
| `tools/answer.js` | `answer(question, opts)`: the one answer function the typed path uses now and the voice path will use later. |
| `tools/tests/registry.test.js`, `loop.test.js`, `check.test.js`, `github.test.js` | No-key tests with a scripted `FakeClient` and a stubbed `fetch`. |
| `tools/tests/eval.test.js` | The billed eval: 5 questions × 2 models. `describe.skipIf(!OPENROUTER_API_KEY)`. It writes rows to `tools/eval-results.json`, which feed `CHECKS.md`. |
| `tools/CHECKS.md` | The eval table, the three totals, Misuse cases, What the check cannot catch, The cost of a tool, and the linter's findings. |
| `api/chat.js` | Vercel function: validates the question, calls `answer()`, returns `{answer, trace, stoppedBy, cost, check}`. |
| `vite.config.js` | A dev-only middleware that serves `/api/chat` through the same handler, so `npm run dev` works without the Vercel CLI. |
| `src/Home.jsx`, `src/App.css` | The hero input POSTs to `/api/chat` and shows the answer (a pending state, then an `aria-live` answer line). |
| `package.json` | Adds `vitest` (dev) and the scripts `test` (no key) and `eval` (billed). |
| `.env.example` | `OPENROUTER_API_KEY=`, `CHAT_MODEL=`, `GITHUB_TOKEN=` with no values. |

### Order of work
Each step writes its tests first, runs them so they fail, and commits them failing. Then it writes
the code and commits the green run. The history shows red before green.

1. **Registry and validation:** the single-shot result, bad arguments (missing, wrong type,
   unexpected key, bad JSON), unknown tool, and the side effect held. Then `schema.js` and
   `registry.js`.
2. **GitHub tool:** a stubbed `fetch` for 200, 404 (lists public repos), 403 rate limit, network
   error, and timeout. Then `github.js`.
3. **Loop:** the scripted model for the single shot (result returned as a `tool` message with the
   right `tool_call_id`), a bad call followed by a correction, an unknown tool, the endless caller
   stopped at the cap with the program's sentence, the side effect held through the loop, and
   parallel calls. Then `loop.js`.
4. **Claim check:** an invented SHA, date, quote, a not-found repository described as real, and
   commit talk with no tool call are all flagged. Supported answers pass. Then `check.js`. Then
   `npm run lint` and record the findings.
5. **Wire into the chatbot:** `prompt.js`, `openrouter.js`, `answer.js`, `api/chat.js`, the Vite
   dev middleware, and the hero input. Check by hand: one real question through `npm run dev`.
6. **Billed eval:** `eval.test.js` on both models, then `CHECKS.md`.
7. **Findings, tag, push:** `week08-submitted`.

### Risks
| What could break | How I'd notice / what I'd do |
|---|---|
| The model never calls the tool. | Eval question 1 fails the "must call" check. Make the tool description an instruction ("call this before …"). |
| The model answers recent-work questions from the profile and invents activity. | The claim check flags commit talk without a tool result. Eval question 4 targets this. |
| GitHub rate limit (60/hour unauthenticated; Vercel shares IPs). | The tool returns a rate-limit error result. Set `GITHUB_TOKEN` (public read-only, no scopes) in Vercel env. |
| An error message the model can't act on, so it retries until the cap. | The trace shows repeated identical calls. Every error says what to do instead. |
| The key leaks into the repo or the browser. | `git grep -nE "sk-or-"` stays empty. The browser only talks to `/api/chat`. `.env*` is already gitignored. |
| The profile drifts from the page, because the page still has its own copy of the data. | Accepted for Week 8. Fixed by Week 6 step 1. |
| No voice path exists yet. | The lab expects typed and voice both to use the answer function. Only typed exists, and that is stated in `CHECKS.md`. Week 7's route will import `answer()`. |

### Questions asked about this plan
- **If the model asks for the tool with the wrong argument name, what exactly goes back to it, and
  what does the test assert?** For example, `{"repository": "traypal"}`. The first problem
  `validate` finds is the missing required key, so the result is `{"error": "missing required
  argument 'repo'. Call recent_commits with {\"repo\": \"<name>\"}"}` as a `tool` message with
  that call's id. The test asserts the error text, that `recentCommits` was not called, that the
  loop asked the model again, and that the corrected second call ran.
- **What stops a model that asks for the same tool ten times, and what does the visitor see?**
  The step cap: four model calls, counted in code, not by the model. After the fourth, the loop
  returns the fixed sentence "I couldn't finish looking that up. Try asking about one repository at
  a time." with `stoppedBy: "cap"`. The test scripts ten tool calls and asserts that only four were
  sent and the program's sentence came back.
- **If the model answers about a repository the tool said doesn't exist, which line of code
  notices?** `checkAnswer` in `tools/check.js`. It collects every `found: false` repository from the
  trace and flags any answer sentence that names one without a not-found phrase.

### Proof
| Kind | What | What it proves | What it costs |
|---|---|---|---|
| No key | `npm test` | The six misuse cases (single shot, bad arguments, unknown tool, endless caller, side effect held, unsupported claim) plus GitHub errors and parallel calls, all against a scripted model and a stubbed `fetch`. It proves that **our code** handles each case every time. It doesn't prove a real model behaves. | $0, under a second, deterministic. |
| No key | `npm run lint` | ESLint over `tools/` and `api/`. The findings are recorded in `CHECKS.md`. | $0 |
| Billed | `npm run eval` with `OPENROUTER_API_KEY` set | 5 questions × `minimax/minimax-m3` and `anthropic/claude-haiku-5.5`: which tools were called, steps, must/must-not words, the claim check, cost, and seconds. It proves how **real models** use the schema, and it measures the cost of a tool call. It is a sample, not a guarantee. | About $0.01–0.02 per run. Not run in CI. |
| By hand | `npm run dev`, then ask "What has Ethan been working on lately?" in the hero | The tool is wired into the real answer path. The trace in the response shows the call and its result. | One question, under $0.001. |

**Approved by:** Ethan Ambrossi, 2026-11-11

---

## TrayPal repositories and the hero chat view

Implements spec §7–8. Same rule as Week 8: tests are committed failing, then the code.

### Files
| File | Change |
|---|---|
| `tools/github.js` | `PRIVATE_REPOS` map, `author=weambrossi`, `TRAYPAL_GITHUB_TOKEN`, the "not connected" and "unavailable" errors. |
| `tools/schema.js`, `tools/prompt.js` | Name `traypal` and `traypal_mobile` and say that only Ethan's commits are shown. |
| `tools/tests/github.test.js` | Without the token, nothing is fetched. With it: the URL uses joudbitar, `author=weambrossi`, and the TrayPal token (never `GITHUB_TOKEN`). 404/403 give "unavailable". Public repos are unchanged and never get the TrayPal token. |
| `src/chatThread.js`, `tools/tests/chatThread.test.js` | The reducer and its tests: the first ask opens the chat view, answers attach to the right question, a failure keeps the thread, and a follow-up appends. |
| `src/HeroChat.jsx` (moved out of `Home.jsx`), `src/App.css` | The chat view, fades, follow-up input, and reduced motion. |
| `.env.example`, `CLAUDE.md` | Add `TRAYPAL_GITHUB_TOKEN`. |

### Order
1. TrayPal tool tests (failing), then the code. 2. Reducer tests (failing), then the reducer.
3. Chat view UI. 4. `npm test`, lint, build, and a by-hand check in the browser: first question,
follow-up, scroll to Experience, reduced motion, and a phone-width viewport.

### Risks
| Risk | Handling |
|---|---|
| A broad token leaks from Vercel. | Only a token limited to the two repos is planned. Until Joud makes one, the feature stays off. |
| Joud's commits show up as Ethan's. | `author=weambrossi` filters on the server, not in the prompt. A test asserts the parameter. |
| The thread grows past the hero and runs into the tagline or the next section. | The thread scrolls inside the hero with a max height. Check by hand at phone and laptop sizes. |
| The fade feels slow or janky. | Opacity and background only, 400 ms, and none with reduced motion. |

### Proof
No key: `npm test` (tool and reducer). By hand: `npm run dev` with and without
`TRAYPAL_GITHUB_TOKEN`. "What has Ethan shipped on TrayPal mobile lately?" should say "not
connected yet" without the token, and list only Ethan's commits with it.

**Approved by:** Ethan Ambrossi, 2026-11-11

---

## Follow-up context

Implements spec §9. Tests are committed failing first.

| File | Change |
|---|---|
| `tools/history.js` + `tools/tests/history.test.js` | `cleanHistory(raw)`: keep the last 3 well-formed items and drop the rest. No throws. |
| `tools/loop.js`, `tools/tests/loop.test.js` | `runLoop({history})` puts the turns between the system prompt and the question, in order. |
| `tools/answer.js`, `tools/prompt.js`, `tools/tests/answer.test.js` | Pass the cleaned history through. A prompt rule says history is context, not a source. The check's allowed text excludes the history (a test: a forged earlier answer repeated now is still flagged). |
| `api/chat.js`, `tools/tests/answer.test.js` | Read `history` from the body. A malformed history still gets a 200 answer. |
| `src/chatThread.js`, `tools/tests/chatThread.test.js` | `historyFor(state)`: the last 3 `done` turns, without errors or the pending one. |
| `src/HeroChat.jsx` | Send `history: historyFor(thread)` with each question. |
| `tools/tests/eval.test.js` | Case 6, `follow-up`: history "most recent job?" → JPMorgan 2026, then "what about before that?". The answer must mention the Trinity TA role or Strategic Value Partners (corrected while building: the TA job, Jan–May 2026, is the one right before JPMorgan). |

**Proof:** `npm test` (no key). The eval's follow-up case on M3 (under 1¢). The screenshot flow
asks "what was his most recent job?" and then "what about before that?".

**Risk:** a forged history steering the answer. Covered by the prompt rule plus the check not
trusting history, and tested with a scripted model.

**Approved by:** Ethan Ambrossi, 2026-11-11

---

## Week 7

Implements spec "Week 7: spoken interface" (§10–13). Tests are committed failing first, then the
code that makes them pass.

### Files
| File | What |
|---|---|
| `voice/check.js` + `voice/tests/check.test.js` | `words`, `wer`, `compare` (spec §12). No key. |
| `voice/transcribe.js` + `voice/tests/transcribe.test.js` | `transcribe()`, `transcribeFile()`, `transcribeSet()`, CLI. Tests use a stubbed `fetch`: request shape, usage read, empty text, HTTP error, unknown extension. |
| `voice/speak.js` + `voice/tests/speak.test.js` | `speak()`, `speakable()`, `estimate()`, CLI. Stubbed `fetch`: audio saved, JSON reply refused, PCM wrapped as WAV, markdown stripped, three-sentence cap. |
| `api/voice.js` + `voice/tests/route.test.js` | The route. Mocked transcriber/answer/speaker: 405, 413, 415, empty transcript, happy path costs, TTS failure still returns text. |
| `tools/answer.js` | `answer(q, {spoken: true})` adds one prompt line asking for a spoken answer. |
| `vite.config.js` | Dev middleware for `/api/voice`. |
| `src/HeroChat.jsx`, `src/App.css` | Mic button, 60 s cap, file fallback, shows transcript and plays the answer. |
| `voice/clips/` | `course/` (the three course WAV clips and their person-written `expected.json`), and my two clips with `expected.json` written before transcription. |
| `voice/tests/eval.test.js` | Billed, skipped without a key: every clip once per transcriber, one speech call per model. |
| `voice/test_browser.py` | Playwright: upload a clip through the page, then the three key/provider assertions. |
| `voice/transcripts*.json`, `voice/answer-*.{wav,mp3}`, `voice/CHECKS.md` | The evidence. |

### Order of work
1. Checker tests (failing) → `check.js` (green) → `npm run lint`.
2. Transcriber and speaker tests (failing) → `transcribe.js`, `speak.js` (green).
3. Route tests (failing) → `api/voice.js`, `answer({spoken})`, Vite middleware (green).
4. Recorder in the hero; check by hand in `npm run dev`.
5. Billed: course clips on both transcribers; my answer spoken by both voices.
6. Browser check; one real turn through the microphone → **One turn** in `CHECKS.md`.
7. My own clips: record, write `expected.json` first, convert to WAV, transcribe on both models,
   listen and record which got my name right.
8. Tag `week07-submitted`, push.

### Risks
| What could break | How I'd notice / what I'd do |
|---|---|
| Whisper hears "Ambrossi" as "Ambrosi"/"Ambrosia". | `must_contain` fails the clip and names the word. The chatbot still answers (the prompt is about Ethan regardless), and the hero shows the transcript, so the visitor sees the mishearing. |
| A visitor holds the mic for a minute. | The recorder stops at 60 s (~1 MB webm, ~$0.0002 on Whisper). The server refuses anything over 4 MB with 413 before calling a model. |
| A format the model rejects (e.g. Safari's `audio/mp4`). | Unknown types → 415 before billing. A known type the provider still rejects → its error message in a 502, never a crash. |
| MP3 header lies about length, transcript stops halfway. | Fixtures are WAV. Audio seconds in `CHECKS.md` compared with the clip length. |
| Speech returns JSON (bad voice id). | `speak()` refuses non-audio and the route reports `tts_error`; the text answer still shows. |
| The spoken answer invents something. | Same `answer()` and claim check as typed; `check` is returned with the turn. |
| Key leaks to the browser. | Browser check's last three assertions; `git grep -n "sk-or-"` stays empty. |
| Vercel's 4.5 MB body limit. | The 4 MB cap is under it. |

### Questions asked about this plan
- **If the transcriber turns my name into a different word, what does the chatbot do with the
  question, and which test notices?** The chatbot answers the question as transcribed; because the
  whole site is about Ethan, "what did Ethan Ambrosia build" still gets the right answer, and the
  claim check still guards what's said. The eval notices: `must_contain: ["Ambrossi"]` fails that
  clip and `CHECKS.md` records which model dropped it. The checker's no-key test
  "a name that must survive is reported even within tolerance" proves the mechanism.
- **What does one voice turn cost, and what if a visitor holds the button for a minute?** About
  $0.005 (spec cost estimate); most is speech and chat. A minute of audio adds ~$0.0002 on
  Whisper, and the recorder stops itself at 60 s; the server's 4 MB cap is the backstop.
- **What does the server do with a recording in a format the model rejects?** Unknown
  `Content-Type` → 415 with the accepted list, nothing billed. If the provider rejects a known
  format, the route returns 502 with the provider's message (no key), tested with a stub.

### Proof
| Kind | What | What it proves | What it costs |
|---|---|---|---|
| No key | `npm test` | Checker: perfect = 0, one substitution in 13 = 1/13, empty = 1 and reported, a name missing within tolerance still fails, a number read as words is a miss, spacing/case ignored. Transcriber/speaker request shapes and non-audio refusal against a stubbed `fetch`. Route status codes and cost totals with mocks. **Our code**, every time. | $0, about a second. |
| No key | `npm run lint` | ESLint over `voice/` and `api/`; findings in `voice/CHECKS.md`. | $0 |
| Billed | `npm run voice:eval` | 5 clips (3 course, 2 mine) × 2 transcribers, checked against person-written text; 1 speech call per model. **Real models**, a sample. | About $0.01 (Whisper ~$0.0001, Scribe ~$0.002, speech ~$0.006). |
| Billed | `voice/test_browser.py` with the dev server up | The page → `/api/voice` → answer and audio; the browser never sends a key or calls OpenRouter. | One turn, about $0.005. |
| By hand | One microphone turn | The **One turn** section: transcript, answer, three costs, total. | About $0.005. |

Drafted with Claude Code at Ethan's request, 2026-11-15.

**Approved by:** Ethan Ambrossi, 2026-11-15

---

## Abuse guards (portfolio hardening)

Branch `abuse-guards`. One feature, one PR. Tests first, then code, as before.

1. Intent and spec §14 (above), then this plan. **Approval:** Ethan, on the pull request.
2. `tools/tests/limits.test.js` and `tools/tests/guards.api.test.js` (failing): limiter, budget,
   origin, client key, log whitelist, and the chat route's 429/403/503/400 and log behavior.
3. `tools/limits.js`; wire into `api/chat.js`. Tests green.
4. `voice/tests/guards.test.js` (failing), then wire into `api/voice.js`, replacing the voice log line
   that held the transcript and the answer.
5. `answer()` logs a count, not claim text.
6. Record in `CHECKS.md` (after deploy): the Vercel WAF rule, the credit limit on the key.

### Risks
| What could break | How I'd notice / what I'd do |
|---|---|
| In-memory limits reset when Vercel starts a new instance, so a patient attacker gets more than 8 a minute. | Said plainly in spec §14. The credit limit on the key and the daily cap are the real ceiling; the WAF rule is the edge limit. |
| Everyone behind one school or office address shares a limit. | 8 a minute is generous for one human; the 429 message says to wait a minute. |
| A wrong `x-forwarded-for` on another host puts everyone in one bucket. | The key falls back to the socket address, then `unknown`. Re-check if the host changes. |

### Questions asked about this plan
- **What stops a visitor from running up the bill by changing the question each time?** The per-address
  limit (8 a minute), the 500-character cap, the step cap of 4 calls per question, `max_tokens`, the
  daily cap in code, and the credit limit on the key. The last two are independent of the first.
- **What would make the log leak personal data?** A new field. `logLine` keeps a whitelist, and the
  test sends a question, answer, address and email through it and expects none to come out.

### Proof
| Kind | What | Cost |
|---|---|---|
| No key | `npm test`: limiter, budget, origin, key, log whitelist, both routes' refusals before any model call | $0 |
| By hand | After deploy: 10 quick requests with `curl` get a 429; a request with a foreign `Origin` gets 403 | about $0.01 |

**Approved by:** Ethan Ambrossi, 2026-12-21 (in chat), after the work was built and merged.

---

## Cited sources

Branch `cited-sources`. One feature, one PR; tests before the code they test.

1. Intent and spec §15 (above). **Approval:** Ethan, on the pull request.
2. `tools/tests/sources.test.js`, a `chatThread` test, and an API test (failing).
3. `tools/sources.js`; prompt rule 8; `answer()` parses the reply; routes return `sources`.
4. Chat thread keeps `sources`; the hero shows "From the site:" under the answer.
5. Billed eval: three citation cases on two models (about two cents). Result in `CHECKS.md`.

### Risks
| What could break | How I'd notice / what I'd do |
|---|---|
| A model answers in plain text, or wraps JSON in prose. | The parser degrades to a plain answer; the tests cover both. A model that never complies would show as empty `sources` in the eval. |
| A model cites a real id for the wrong claim. | Not caught by code: the id is real, the fit is a judgment. The eval checks the right id is cited for three questions; it cannot prove every citation fits. Recorded in `CHECKS.md`. |
| The JSON wrapper shows in the hero. | The eval asserts no `{` or `"sources"` in any shown answer. |

### Questions asked about this plan
- **What if the model cites an entry that does not exist?** `indexProfile()` is the allow-list; the id
  is dropped and the answer still shows.
- **Why not scroll to the entry?** The page does not render from `profile.json` yet, so an entry has
  no anchor. That refactor is a PR of its own.

**Approved by:** Ethan Ambrossi, 2026-12-21 (in chat), after the work was built and merged.

---

## Where the approved plan above and the repository differ

Written after the fact, 2026-12-05, by a coding agent. The approved text above is left as it was.
The October build of steps 1 to 5 (`lib/`, `scripts/eval.mjs`, `tests/`) was never merged into
`main`; Week 8 rebuilt the chatbot under `tools/`. `api/prompt.js`, `api/validate.js`,
`src/scrollToSource.js` and `tests/*.test.js` do not exist. The page was moved onto `profile.json`
only in the last section below. Scroll-and-highlight (step 6) is not built.

---

## Deploy (written after the fact)

**Written 2026-12-05, after the work merged (PR #13, 2026-12-02). No plan section existed
beforehand, so this records what was done. It is not a plan anyone approved.** Spec §16.

| File | What it does |
|---|---|
| `scripts/live-check.mjs`, `tools/tests/livecheck.test.js` | Leak patterns and route refusals against a live URL |
| `vercel.json` | Function durations and security headers, including the CSP |
| `scripts/serve-csp.mjs` | Serve `dist/` with those headers locally |
| `DEPLOY.md` | The dashboard steps only Ethan can do |

Order in history: live-check script and tests (75ef454), then config, hosting decision and steps
(89dea6c). The gate then failed on a fake key in the test (fixed in PR #14).

**Still open:** the four hosting.md checks are not recorded, and the key's limit and the firewall rule
are not confirmed. (The four checks were recorded on 2026-12-14, `CHECKS.md`.)

**Reviewed by:** Ethan Ambrossi, 2026-12-21 (in chat). This section was written after the work, so it
records what was done; it was never a plan approved beforehand.

---

## Profile honesty (written after the fact)

**Written 2026-12-05, after the work merged (PR #15, 2026-12-02). No plan section existed
beforehand. It is not a plan anyone approved.** Intent: `intent/profile-honesty.md`.

Changed `src/profile.json`, the matching text in `src/Home.jsx` and `src/projects.js`, three
adversarial cases, and added `tools/tests/profile.test.js`. The PR says the tests failed 4 of 8 before
the edits; it is a single commit, so history does not show the red run.

**Reviewed by:** Ethan Ambrossi, 2026-12-21 (in chat). This section was written after the work, so it
records what was done; it was never a plan approved beforehand.

---

## Finish the portfolio (2026-12-05)

Implements [`intent/finish-portfolio.md`](intent/finish-portfolio.md) and spec §17.

**This section was not approved before the code was written**, which `CLAUDE.md` asks for. Ethan
asked an agent to do the work in one pass on a local branch. Read this and the diff before merging;
nothing here is pushed.

### Order (each behavior change: failing tests committed first)
1. Housekeeping: untrack `.DS_Store`; copy the October 7 eval results into `evals/`.
2. Page renders from `profile.json` (`src/Home.jsx`, `src/projects.js`, `tools/tests/page.test.js`).
3. Citations link to entry anchors (`tools/sources.js`).
4. `skills` and `learningGoals` (`src/profile.json`, `tools/sources.js`, `tools/prompt.js`, one
   adversarial case).
5. MPI Microbenchmarks card.
6. Remove the placeholder cards, in one commit with its test, so `git revert` restores them.
7. `ANNOTATION.md`, `CHECKS.md` "Deployment", `REVIEW.md`.

### Risks
| What could break | How I'd notice |
|---|---|
| Moving data to JSON changes what renders | A test renders the page and looks for every bullet and id; browser screenshots |
| The year rails stop working | Browser check of every rail link |
| The longer prompt changes model behavior | Cannot be tested without a billed run. Open until Ethan runs `npm run eval:adversarial` |
| A skill list that overstates | Test: each skill's name appears in each cited entry. Judgment of "skill" is still Ethan's |

### Proof
`npm test`, `npm run lint`, `npm run build`, and a headless browser pass over the built site with no
API route (so no billed call is possible).

**Approved by:** Ethan Ambrossi, 2026-12-21 (in chat), after the work was built and merged.

---

## Chat additions (2026-12-08)

Implements spec §18 to §20 and `intent/film-links.md`, `intent/starter-questions.md`,
`intent/how-it-works.md`. Drafted by a coding agent; approved by Ethan before any code.

### Branches (in this order; each merged before the next starts)
| Branch | Files | Tests first (committed failing) |
|---|---|---|
| `chat-film-links` | `tools/sources.js` (`watch` field), `src/HeroChat.jsx` (`linkFilms()` pure helper + render), `tools/prompt.js` (one sentence in rule 8), `tools/tests/eval.test.js` (two cited cases) | `tools/tests/sources.test.js`: §18 behaviors 1, 4. New `src/linkFilms.test.js` (or under `tools/tests/`): behaviors 2, 3, 5 on the pure helper, no DOM |
| `chat-starter-questions` | `src/HeroChat.jsx` (`STARTERS`, `askQuestion`), `src/App.css`, `tools/tests/eval.test.js` (three starter questions verbatim) | `tools/tests/page.test.js` or a new render test: starters on first render, POST body on click, gone after a turn, disabled while pending |
| `chat-how-it-works` | `src/HowItWorks.jsx` (new), `src/App.jsx` (route), `src/HeroChat.jsx` (link), `src/App.css` | Route renders; link present before and after a turn; each number constant appears in its named source file |

`chat-additions-spec` (this branch: the three intents, spec §18 to §20, this plan) merges first.

### What I can't do without you
- **Billed eval.** The new eval cases and the prompt sentence in §18 change model behavior, and the
  How-it-works page quotes the adversarial result. Run once after `chat-film-links` merges:
  `npm run eval` and `npm run eval:adversarial` (a few cents: run 6, 34 cases on M3, cost $0.0165). Record in `CHECKS.md`.
  The How-it-works branch does not merge until that result is in.
- **Approvals** on the three intents and this section.

### Risks
| What could break | How I'd notice |
|---|---|
| The extra prompt sentence shifts other answers | Billed adversarial rerun, compared with run 6 |
| Linking text inside the answer opens an HTML-injection path | The helper returns React nodes from plain strings, never `dangerouslySetInnerHTML`; behavior 5 test with `<script>` in the text |
| Starters break type-to-chat or the caret | Existing hero tests plus a headless browser pass |
| The How-it-works page drifts from `CHECKS.md` | Behavior 3 test fails when a number no longer appears in its source |
| Mobile layout of three starters | Headless pass at 375 px wide |

### Proof per branch
`npm test`, `npm run lint`, `npm run build`, and a headless browser pass over the built site with no
API key (so no billed call happens).

**Approved by:** Ethan, 2026-12-08 (in chat)

## Company links (2026-12-14)

Implements spec §24. Requested by Ethan in chat, 2026-12-14.

| Step | Files |
|---|---|
| Find company names | `src/linkCompanies.js` (new), `tools/tests/linkCompanies.test.js` (new) |
| Render and scroll | `src/HeroChat.jsx` |

**Proof:** `npm test`, `npm run lint`, `npm run build`, and a headless click on each name with a stubbed
`/api/chat` (nothing billed).

**Approved by:** Ethan Ambrossi, 2026-12-21 (in chat), after the work was built and merged.

## More projects (2026-12-08)

Implements spec §21 and `intent/more-projects.md`. Drafted by a coding agent.

| Step | Files |
|---|---|
| Screenshots | `public/projects/{curiodex,house-of-livvy,tucker}/*.jpg` |
| Profile | `src/profile.json`: three entries, no annotations |
| Case studies | `src/projects.js`: three `study` blocks; `src/Home.jsx` + `src/App.css`: image covers |
| Tests | `tools/tests/moreProjects.test.js`: new cards link to their studies; every study image exists |

**Proof:** `npm test`, `npm run lint`, `npm run build`, and a headless pass over each case study.
**Risk:** longer profile changes chatbot answers; noticed only by the billed eval (not run).

**Approved by:** Ethan Ambrossi, 2026-12-21 (in chat), after the work was built and merged.

## Live words while speaking (2026-12-14)

Implements spec §23. Requested by Ethan in chat, 2026-12-14.

| Step | Files |
|---|---|
| Recognition helper | `src/liveSpeech.js` (new), `voice/tests/liveSpeech.test.js` (new) |
| Input and recorder | `src/HeroChat.jsx` |

**Proof:** `npm test`, `npm run lint`, `npm run build`, and a headless pass with a stand-in recognizer
and a stubbed `/api/voice` (nothing billed).
**Risk:** a browser gives the microphone to the recognizer and the recording is silent. Touch devices
are skipped for this reason; desktop Chrome and Safari need a real spoken try.

**Approved by:** Ethan Ambrossi, 2026-12-21 (in chat), after the work was built and merged.

## Spoken follow-ups (2026-12-14)

Implements spec §13 (history). Requested by Ethan in chat, 2026-12-14.

| Step | Files |
|---|---|
| Read the form, pass history on | `api/voice.js`, `voice/tests/route.test.js` |
| Send recent turns with the recording | `src/HeroChat.jsx` |

**Proof:** `npm test`, `npm run lint`, `npm run build`, and a headless typed question then a spoken
follow-up with stubbed routes (nothing billed).

**Approved by:** Ethan Ambrossi, 2026-12-21 (in chat), after the work was built and merged.

## Advocate (2026-12-14)

Implements spec §25 and `intent/advocate.md`. Requested by Ethan in chat, 2026-12-14.

| Step | Files |
|---|---|
| Verdict rule | `tools/prompt.js` |
| Cases | `tools/adversarial.json`: four `advocacy` cases and one fabrication bait; `tools/judge.js`: category required |
| Test | `tools/tests/answer.test.js`: the prompt allows a verdict and keeps the facts strict |

**Proof:** `npm test`, `npm run lint`, `npm run build`; then one billed `npm run eval:adversarial`.
**Risk:** "take his side" loosens the flattery and missing-skill answers; noticed by the billed eval.

**Added the same day (spec §26):** prompt rule 10 and the `advocacy-good-at` case, for broad questions.

**Approved by:** Ethan Ambrossi, 2026-12-21 (in chat), after the work was built and merged.
