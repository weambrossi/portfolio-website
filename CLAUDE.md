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
# env       OPENROUTER_API_KEY, CHAT_MODEL   (Vercel env vars; .env.local for local dev, never committed)
```

## Conventions
- Language: JavaScript (React for the page, Node for `api/` serverless functions).
- Models via OpenRouter: primary xiaomi/mimo-v2.6-flash, comparison minimax/minimax-m3.
- `src/profile.json` is the single source of truth. Every citable entry has an `id` equal to its DOM anchor.
- Design notes live in `docs/`; chain docs (`spec.md`, `plan.md`, `CHECKS.md`, `ANNOTATION.md`) at the root.

## Working rules
- Write or update `intent/` and `spec.md` before code. Get `plan.md` approved before implementing.
- One feature per branch and pull request.
- Never commit `.env*` files or an API key. The key lives only in Vercel's environment settings.
- Nothing goes in the profile that isn't shipped work or a fact Ethan wrote. Aspirational items go in `notYet`.

## Common mistakes
Things the agent got wrong before and must not repeat. Add to this list as they happen.
