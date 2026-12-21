# Intent: finish the portfolio for submission

Drafted by a coding agent on 2026-12-05 from the assignment sheet and an audit of `main` (515e16a).
Ethan asked for the portfolio to be made ready to test and submit.

## Goal
`main` plus this branch has what the CPSC-415 portfolio sheet lists, as far as it can be done from
facts already in the repository, with every gap that only Ethan can fill named plainly.

## Who it is for
Ethan, who has to confirm it, submit it, and defend it. The instructor, who grades the chain as much
as the code.

## Constraints
- No invented experience, motivations, or lessons. Annotation text the agent writes is a draft and
  stays out of `src/profile.json` until Ethan rewrites it.
- No billed model calls, deploys, pushes, tags, or settings changes.
- No new dependency. Tests before the code where behavior changes.
- Anything written after the work it describes says so. No backdating, no filled-in approvals.

## Not in scope
Scroll-and-highlight (`intent/scroll-to-source.md`), the fact bank's missing answers, running the
billed evals, and deploying.

## Success looks like
- The profile has skills (each tied to shipped entries) and learning goals.
- The page renders from `src/profile.json`; each citable entry has its `id` on the page.
- MPI Microbenchmarks has a card. Cards with no evidence behind them are gone, in one revertible commit.
- `ANNOTATION.md` and `REVIEW.md` exist and say what is draft and who reviewed what.

## Open questions
- Is ShellyCLI a real project? (Local `shelly-cli-*` folders are DSA Lab exercise checkouts.)
- Ethan's learning goals beyond the one already written in the not-yet list.

**Approved by:** Ethan Ambrossi, 2026-12-21 (in chat), after the work was built and merged.
