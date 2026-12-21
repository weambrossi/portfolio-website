# Intent: cited sources

## Goal
Every answer says which entries on the site it came from, so a visitor can check a claim instead of
taking the chatbot's word for it. This is the part of `intent/scroll-to-source.md` that the Week 8
tool work set aside ("Citations come back with the scroll-to-source step").

## Who it is for
A recruiter or collaborator reading an answer in the hero, who today has to trust it. And me, in the
defense: a cited id is a claim I can check against `profile.json` in code.

## Constraints
- The model's reply is untrusted. An id that is not in `profile.json` never reaches the page.
- The page renders from its own inline data (the move to `profile.json` was not finished), so there
  is no per-entry anchor to scroll to. Citations link to the section (or case study) that holds the
  entry. Full scroll-and-highlight stays in `intent/scroll-to-source.md` and is not done here.
- No new dependency, no extra model call. The reply is one JSON object instead of one string.

## Not in scope
- Scroll-and-highlight of the single entry (needs the page rendered from `profile.json`).
- Citing tool results (GitHub commits): those answers have no profile entry, so `sources` is empty.

## Success looks like
- "What is Wright?" shows "From the site: Wright", linking to the Wright case study.
- "Is he a native Swift developer?" shows the not-yet entry as plain text, since the page has no place for it.
- A refusal shows no sources. A made-up id from the model is dropped.

## Open questions
None.

**Note, 2026-12-21:** the page now renders from `src/profile.json` (spec §17), so the constraint above
about inline data describes the site when this was written. Citations now link to the entry itself.

**Approved by:** Ethan Ambrossi, 2026-12-21 (in chat), after the work was built and merged.
