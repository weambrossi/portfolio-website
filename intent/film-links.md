# Intent: film links in answers

## Goal
When the chatbot answers about one of Ethan's films, the answer includes a link the visitor can
click to watch that film on YouTube.

## Who it is for
A visitor who asks "What films has he made?" or "Tell me about The Territory". Today the answer names
the film and cites it, and the citation scrolls to the Studio card; they have to find the card and
click again to watch.

## Constraints
- The link comes from `src/profile.json` (each `studio` entry's `url`), never from the model. The
  model only cites the film's `id`, as it does today (spec §15).
- No new dependency, no extra model call, no change to the reply contract.
- Spoken answers stay free of URLs (the `SPOKEN` rule); the link appears only on screen.

## Not in scope
- Embedding or playing the video inside the chat.
- Linking films the answer names but does not cite.
- Listing more than three films in one answer (the citation cap stays at three; the Studio
  section shows all of them).

## Success looks like
- "What is The Territory?" shows an answer in which "The Territory" is a link that opens its YouTube
  video in a new tab.
- "What films has he made?" links each film it cites (up to three).
- A made-up film, or a film the model names without citing it, gets no link.

## Open questions
None.

**Approved by:** Ethan, 2026-12-08 (in chat). Drafted by a coding agent from his request.
