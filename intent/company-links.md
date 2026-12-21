# Intent: company links in answers

## Goal
When the chatbot names a company Ethan worked for, the name is underlined, and clicking it scrolls the
page down to that job in Experience.

## Who it is for
A visitor who asks "Where has he worked?" and wants to read about one of the jobs.

## Constraints
- Names and anchors come from `src/profile.json`, never from the model.
- No new dependency, no extra model call, no change to the reply contract.
- Respects `prefers-reduced-motion`.

## Not in scope
- Scrolling without a click, or highlighting the entry (`intent/scroll-to-source.md`).

## Success looks like
- A list of his jobs underlines JPMorgan Chase, Strategic Value Partners and Trinity College, and each
  one scrolls to its entry.
- "He studies at Trinity College" gets no link: that is his school, not the job.

Requested by Ethan in chat, 2026-12-14. Drafted by a coding agent.

**Approved by:** Ethan Ambrossi, 2026-12-21 (in chat), after the work was built and merged.
