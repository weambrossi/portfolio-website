# Intent: "How this works" page

## Goal
A short page, reached by a small "How this works" link near the hero chat, that explains in plain
words how the chatbot is built and kept honest: it answers only from the profile, cites its sources,
checks its own claims, refuses what it can't support, is tested against an adversarial set, and is
guarded against abuse and cost.

## Who it is for
A hiring engineer or technical recruiter. Today the chatbot looks like any chatbot; the engineering
that makes it trustworthy is only in the repository, which they won't open.

## Constraints
- Every number on the page (pass rates, cost per question, rate limits, spending cap) is copied
  from `CHECKS.md`, `spec.md` or the code, with the date it was measured. Nothing estimated is shown
  as measured.
- It describes what is built, not what is planned. Unbuilt items (streaming, scroll-and-highlight)
  are left out, not presented as features.
- Same hash router and styling as the case studies; no new dependency.
- No secrets, keys, limits that would help someone abuse the route beyond what the 429/503
  responses already reveal.

## Not in scope
- A live dashboard of usage or cost.
- Showing the full system prompt.
- A link to the repository while it is private (add one when it is public).

## Success looks like
- The link is visible next to the chat on load and after the first answer, and opens the page.
- The page reads in under a minute and has a way back to the home page.
- Each claim on the page can be traced to a line in `CHECKS.md`, `spec.md` or the code.

## Open questions
- Should the page link to the GitHub repository once it is public? (Default: no link until it is.)

**Approved by:** Ethan, 2026-12-08 (in chat). Drafted by a coding agent from his request.
