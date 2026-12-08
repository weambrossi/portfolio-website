# Intent: starter questions

## Goal
Under the hero's "Ask about me" box, before anyone has asked anything, show three short questions a
visitor can click to ask at once.

## Who it is for
A recruiter skimming the page for a few seconds. Today they see an empty box and have to think up a
question; most won't. The starters also steer them toward questions the chatbot is tested on.

## Constraints
- Every starter is a question the billed eval checks, so it is known to answer well and cite a source.
- A click asks exactly as typing does (same route, same guards, same cost).
- Keyboard and screen-reader usable (real buttons). Type-to-chat and the blinking caret keep working.
- No new dependency.

## Not in scope
- Starters for follow-ups after the first answer.
- Choosing starters per visitor, rotating them, or having the model suggest them.

## Success looks like
- On load, three questions sit under the box: "What has he built with AI?", "Where has he worked?",
  "What films has he made?".
- Clicking one shows it as the question and the answer follows, exactly as if it had been typed.
- Once the first question is asked, the starters are gone.

## Open questions
None.

**Approved by:** Ethan, 2026-12-08 (in chat). Drafted by a coding agent from his request.
