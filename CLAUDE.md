# Project conventions

## What this repository is
Ethan Ambrossi's personal site (React + Vite, deployed on Vercel) with a grounded chatbot in the
hero that answers only from `src/profile.json` and scrolls to the entry it cites.
See [`spec.md`](spec.md) and [`intent/`](intent/).

## Commands
```
# dev       npm run dev
# build     npm run build
# lint      npm run lint
# test      npm test        (no key)     eval  npm run eval  (billed, needs OPENROUTER_API_KEY)
# voice     npm run voice:eval (billed)  node voice/transcribe.js --set voice/clips/expected.json
# env       OPENROUTER_API_KEY, CHAT_MODEL, GITHUB_TOKEN, TRAYPAL_GITHUB_TOKEN   (Vercel env vars; .env.local for local dev, never committed)
```

## Conventions
- Language: JavaScript (React for the page, Node for `api/` serverless functions).
- Models via OpenRouter: primary minimax/minimax-m3, comparison anthropic/claude-haiku-5.5 (Week 8).
- `src/profile.json` is the single source of truth. Every citable entry has an `id` equal to its DOM anchor.
- Design notes live in `docs/`; chain docs (`spec.md`, `plan.md`, `CHECKS.md`, `ANNOTATION.md`) at the root.

## Working rules
- Write or update `intent/` and `spec.md` before code. Get `plan.md` approved before implementing.
- One feature per branch and pull request.
- Never commit `.env*` files or an API key. The key lives only in Vercel's environment settings.
- Nothing goes in the profile that isn't shipped work or a fact Ethan wrote. Aspirational items go in `notYet`.
- Week 8: the chatbot's tools live in tools/. Stages assigned: intent, spec,
  plan, tests. Commit to main.
- The model never runs anything. Every tool request is validated and run (or
  refused) by our code; every problem goes back to the model as a result, not
  an exception. Tools with side effects are never run on the model's request
  alone. The loop has a step cap.
- No model call inside a test that runs without a key; the billed eval is
  separate and skipped when OPENROUTER_API_KEY is unset.
- Week 7: the spoken interface lives in voice/. Stages assigned: intent, spec,
  plan, tests. Commit to main.
- Transcription and speech calls are billed. One transcription per clip, one
  speech call per answer, never a model call inside a loop of tests. Fixture
  clips are WAV; expected.json is written by a person before the model hears it.
- The spoken answer is the chatbot's answer: the refuse-to-fabricate rule
  applies to what is said aloud exactly as to what is typed.
- `.claude/hooks/guard.py` blocks edits to `expected.json`, destructive git/rm
  commands, and installing a package spec.md does not name.

## Common mistakes
Things the agent got wrong before and must not repeat. Add to this list as they happen.

- Do not state a fact about Ethan that the profile does not hold, and check entries against each other:
  it once said "native iOS app" beside a not-yet entry for native iOS, listed HPC as not-yet although
  he had written the MPI suite, and left the 2026 role's type unstated, so the model guessed (PR #15).
- Do not write a whole key-shaped string in a test; the gate's scan matches it (PR #14).
- After changing dependencies, check `npm ci` works: the lock file was once out of sync (fcc41c1).
- New server folders need Node globals in `eslint.config.js` (`voice/` produced 29 errors).
- Never log what a visitor typed or said. The voice route did until PR #11.
- Docs must name files that exist: spec and plan described `api/prompt.js` and `tests/` long after the
  code lived in `tools/`.
- Write the plan section before the code. Deploy and profile honesty merged without one.
- No image, drawing or caricature of a real person, here or in a screenshot of another app (course rule).
- Save an eval's output file before the next run overwrites it; never quote a failure without one.
- When a project changes, recheck its profile entry: Harkness described a replaced app for five days.
