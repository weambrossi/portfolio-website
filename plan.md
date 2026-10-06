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
| `lib/prompt.js` | New. The grounding system prompt (spec §4) and a `buildMessages(question, profile)` function. Kept separate so it's reviewed as its own artifact. |
| `lib/validate.js` | New. Pure functions `parseReply(text)` and `checkReply(reply, validIds)`; no network, so they're unit-testable. *(Moved from `api/` to `lib/` during step 3: Vercel turns every file in `api/` into a public endpoint.)* |
| `tests/validate.test.js` | New. Vitest unit tests for `prompt.js` and `validate.js`. |
| `tests/scrollToSource.test.js` | New (step 6). Unit tests for `scrollToSource.js`. |
| `tests/profile.test.js` | New. Every `id` in `profile.json` is unique; every project has all four annotation fields non-empty; no placeholder project is in the profile; every `id` renders as a DOM element. |
| `tests/adversarial.json` | New. The ten spec questions plus at least two more, each with `expect_kind`, `must_cite` / `must_not_mention`, and `purpose`. |
| `scripts/eval.mjs` | New. Runs `adversarial.json` through `api/chat.js`'s handler against `CHAT_MODEL`, prints PASS/FAIL per case plus token usage. |
| `CHECKS.md` | New. Eval results for both models, failures kept even when unresolved, cost from OpenRouter usage. |
| `package.json` | Add `vitest` (dev) and scripts `test`, `eval`. Nothing else new. |
| `lib/chat.js` | New (step 4). The OpenRouter call and error handling, shared by `api/chat.js` and `scripts/eval.mjs`. |
| `vite.config.js` | Step 4: dev-only middleware serving `/api/chat` locally. |
| `tests/chat.test.js` | New (step 4). Handler contract and failure paths with `fetch` stubbed. |
| `.env.example` | New. `OPENROUTER_API_KEY=` and `CHAT_MODEL=` with no values. |
| `CLAUDE.md` | Commands updated (`vercel dev`, `npm test`, `npm run eval`). |

## Order of work
1. **Profile extraction (no behavior change).** Create `profile.json` from the current inline data,
   point `Home.jsx` and `projects.js` at it, add `id`s to entries. Draft four-question annotations
   for TrayPal and Wright. *(Oct 19 milestone: "profile drafted.")*
2. **Profile tests.** `tests/profile.test.js` + Vitest.
3. **Grounding prompt + validator, offline.** `lib/prompt.js`, `lib/validate.js`, unit tests with
   canned model replies (valid, fenced, prose-wrapped, unknown ids, uncited claim, garbage).
4. **Chat function.** `api/chat.js` (thin handler) + `lib/chat.js` (the OpenRouter call, shared with the eval) wired to OpenRouter; run locally with `npm run dev` (a small Vite middleware serves `/api/chat` from `.env.local`; chosen over `vercel dev` during step 4 so local work needs no Vercel login) and `curl`.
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
| 4 | `npm test` (handler tests with OpenRouter stubbed); `npm run dev`, then `curl -X POST localhost:5173/api/chat -d '{"question":"Where does Ethan work?"}'` | JSON with `kind: "profile"` and `sources` containing `exp-jpmc-2026`. Empty question → 400. |
| 5 | `npm run eval` with each `CHAT_MODEL` | PASS/FAIL per case + summary + tokens, pasted into `CHECKS.md` for both models. Every fabrication case PASSes for the shipped model, or the failure is written up. |
| 6 | Manual run of spec Behavior 1–10 in the browser, plus keyboard-only and reduced-motion checks. | Scrolls to the right entry for 1–2; no scroll for 3, 5, 9, 10; answer readable by screen reader (aria-live). |
| 7 | `npm run eval` against the deployed URL; devtools network tab. | Same results as local; no key visible anywhere in the browser. |

## Subagents and parallel work
None. Each step depends on the one before (the eval needs the function, the UI needs the
function's contract), and the codebase is small enough for one session. A read-only subagent
may be used once in step 1 to diff rendered text before/after the extraction.

**Approved by:** Ethan Ambrossi, 2026-10-06
