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
