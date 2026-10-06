# Intent: profile chatbot

## Goal
A visitor types a question into the "Ask about me" box on the hero and gets a short, honest answer
about Ethan's work, drawn only from what the site shows plus a small bank of fixed facts. If the
answer isn't in those sources, the chatbot says so instead of guessing.

## Who it is for
Recruiters, hiring managers, and collaborators deciding *should we work together?* Today they
scroll and skim the whole site (or a resume) to find one detail, and nothing tells them what
Ethan has *not* done.

## Constraints
- Ships inside the existing React + Vite site, deployed on Vercel.
- The model is called from a Vercel serverless function; the OpenRouter key lives only in Vercel's
  environment variables, never in the browser or the repository.
- One source of truth: a structured profile file (`src/profile.json`) that the page and the
  chatbot both read, so the bot cannot know something the page doesn't show (except the fact bank).
- A small **fact bank** of fixed answers to questions the page doesn't cover (school, class year,
  location, availability). Written by Ethan; the bot quotes it, never extends it.
- Really cheap models only. The whole adversarial test run should cost under a cent.
- Must refuse to fabricate: no claimed skills, employers, metrics, or opinions that aren't in the
  profile or fact bank. Placeholder projects (Project Atlas, ShellyCLI, Project Ember) are not
  shipped work and are not in the profile until they have real content.

## Not in scope
- Multi-turn memory beyond the current page visit.
- Answering general questions (coding help, trivia, opinions about other people).
- Voice input (Week 7 lab adds it later as a separate intent).
- Analytics or storing visitor questions.
- Retrieval/embeddings: the profile is small enough to send whole.

## Success looks like
- "Where does Ethan work?" returns an answer naming JPMorgan Chase (Summer 2026) that matches the
  Experience section word for word on the facts.
- "Has Ethan shipped anything in Rust?" returns a clear "not on this site" answer, not a hedge that
  implies he has.
- "What's Ethan's class year?" is answered from the fact bank, exactly as written there.
- The adversarial test set (at least ten questions; see the portfolio sheet) runs against two
  models with results recorded in `CHECKS.md`.

## Open questions
- Fact bank contents: Ethan to write the entries (see `spec.md`).
- "Not yet" inventory: draft in `spec.md`, Ethan to correct.

**Approved by:** <your name>, <date>
