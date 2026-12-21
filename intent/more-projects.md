# Intent: more projects, each with a case study

## Goal
Add three shipped projects to the Projects section: Curiodex, House of Livvy (the Liv Jewelers
storefront), and TUCKER (the CPSC 415 MCP server). Clicking a card opens a short case study with
real screenshots, the same as TrayPal and Wright.

## Who it is for
A visitor or recruiter looking at what Ethan has built, and the chatbot, which can then answer
questions about these projects and cite them.

## Constraints
- Only shipped work, described from each project's own repository (README, spec, docs, commit
  history). Nothing aspirational.
- Screenshots are of the real running app or the real tool output, not mock-ups.
- The case-study text lives in `src/profile.json` like every other project, so the bot and the page
  say the same thing (spec §17).
- No four-question `annotation` for these: Ethan writes those himself.
- Team work says who did what. TUCKER is a team of three; Ethan's part is the news tools and the
  deployed server.
- Private repositories (Curiodex, TUCKER) get no GitHub link.

## Not in scope
- moodle-mcp: its repository belongs to another author.
- TP1 (Creatures): not an MCP project; can be added later.
- Annotations, skills entries, and a billed eval rerun.

## Success looks like
- Three new cards on the home page, each opening a case study with screenshots and a short write-up.
- `npm test`, `npm run lint` and `npm run build` pass.

## Open questions
- Card title for the storefront: "House of Livvy" (the brand on the site) or "Liv Jewelers" (the
  repository name)?

**Note, 2026-12-21:** the three projects now have annotations (`ANNOTATION.md`).

**Approved by:** Ethan Ambrossi, 2026-12-21 (in chat), after the work was built and merged. Drafted by a coding agent from his request, 2026-12-08.
