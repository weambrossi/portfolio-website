# Intent: scroll to source

## Goal
When the chatbot answers, the page scrolls to the part of the site the answer came from and
briefly highlights it, so the visitor sees the evidence and not just a claim.

## Who it is for
The same visitor as [`profile-chatbot.md`](profile-chatbot.md). Today an answer from a chatbot is
something they have to take on trust; with this, every answer points at the source on the page.

## Constraints
- Every profile entry that can be cited has a stable `id` that is also its DOM anchor on the page.
- The chatbot returns the ids it used; the page scrolls to the first valid one.
- The answer text stays visible (e.g. pinned near the top) while the page scrolls, so scrolling
  doesn't hide what was said.
- Respects `prefers-reduced-motion`: jump instead of smooth scroll.
- Uses the page's existing scroller; no new scrolling library.

## Not in scope
- Highlighting individual words or sentences inside an entry (the whole entry is the unit).
- Scrolling into case-study pages (`#/projects/<slug>`); the bot links to them instead.
- Citing fact-bank answers (they have no place on the page, so no scroll).

## Success looks like
- "Where does Ethan work?" scrolls to the JPMorgan Chase 2026 entry in Experience and highlights it.
- "What is Wright?" scrolls to the Wright card in Projects.
- A declined question ("What's Ethan's salary expectation?") does not scroll at all.
- An id the page doesn't have is ignored instead of breaking the page.

## Open questions
None blocking. The highlight style comes in the plan.

**Approved by:** Ethan Ambrossi, 2026-10-06
