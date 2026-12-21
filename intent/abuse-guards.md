# Intent: abuse guards on the public routes

## Goal
Once the site is public, a stranger (or a script) should not be able to run up my bill, extract more
than the site was built to say, or leave my visitors' questions in a log.

## Who it is for
Me, as the person who pays for the key and answers for the chatbot in the defense. Visitors benefit
indirectly: the chatbot stays up and stays on topic.

## Constraints
- Free-tier host, no new dependency, no database. State is in memory, so each guard is a best-effort
  first line; the hard cap is the credit limit on the site's own OpenRouter key.
- A refused request must not reach a billed call. The guards run before the body is read.
- The log may say that a request happened, how long it took and what it cost. It may not hold the
  question, the answer, what was said aloud, the history, an address, or a header.

## Not in scope
- Accounts, CAPTCHAs, or a persistent store of who asked what.
- Blocking abusive visitors for good. A limit that resets after a minute is enough for this site.
- Streaming the answer (see spec §14 for why: the claim check needs the whole answer first).

## Success looks like
- Nine questions in a minute from one address: the first eight are answered, the ninth gets a 429 with
  `Retry-After`, and the model is called eight times.
- A request from another website's page gets 403.
- When the day's spend passes the cap, the chatbot says it is resting instead of calling the model.
- The server log for a turn shows route, status, milliseconds and cost, and nothing a visitor typed or said.

## Open questions
None.

**Approved by:** Ethan Ambrossi, 2026-12-21 (in chat), after the work was built and merged.
