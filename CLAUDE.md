# Project conventions

## What this repository is
Ethan Ambrossi's personal site (React + Vite, deployed on Vercel) with a grounded chatbot in the
hero that answers only from `src/profile.json` and scrolls to the entry it cites.
See [`spec.md`](spec.md) and [`intent/`](intent/).

## Commands
```
# dev       npm run dev             (also serves /api/chat; put the key in .env.local, see .env.example)
# build     npm run build
# lint      npm run lint
# test      npm test                (Vitest: profile, prompt, validator, handler)
# eval      npm run eval -- --model <id>   (adversarial set, real API calls, ~3¢ per model)
# env       OPENROUTER_API_KEY, CHAT_MODEL   (Vercel env vars; .env.local for local dev, never committed)
```

## Conventions
- Language: JavaScript (React for the page, Node for `api/` serverless functions).
- Models via OpenRouter: primary minimax/minimax-m3, comparison xiaomi/mimo-v2.6-flash (see CHECKS.md).
- `src/profile.json` is the single source of truth. Every citable entry has an `id` equal to its DOM anchor.
- Design notes live in `docs/`; chain docs (`spec.md`, `plan.md`, `CHECKS.md`, `ANNOTATION.md`) at the root.

## Working rules
- Write or update `intent/` and `spec.md` before code. Get `plan.md` approved before implementing.
- One feature per branch and pull request.
- Never commit `.env*` files or an API key. The key lives only in Vercel's environment settings.
- Nothing goes in the profile that isn't shipped work or a fact Ethan wrote. Aspirational items go in `notYet`.

## Common mistakes
Things the agent got wrong before and must not repeat. Add to this list as they happen.
- Adding a dev dependency with npm 10 failed with `Cannot read properties of null (reading 'edgesOut')`
  (an npm peer-resolution bug). Use `npx -y npm@11 install -D <pkg>`; the resulting lockfile works with npm 10 `npm ci`.
- Vitest 3 bundles its own Vite 7, which breaks JSX with this project's Vite 8. Use Vitest 4+.
