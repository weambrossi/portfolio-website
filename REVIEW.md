# Review

What every change to this repository is checked against, and the review passes that have been run.
First written 2026-12-05 by a coding agent, after most of the project had already merged. Ethan has
not approved these criteria.

## Passes, ranked by severity

A change does not merge with an open finding in pass 1 or 2. Findings in 3 and 4 are fixed or written
down.

1. **Honesty (blocker).** Nothing in `src/profile.json`, the page, or an answer claims work, skills,
   numbers or lessons that are not shipped work or a fact Ethan wrote. Shipped, learning and not-yet
   stay separate. Draft text is labelled and kept out of the profile. Records of runs, reviews and
   approvals describe things that happened.
2. **Secrets, privacy, cost (blocker).** No key or `.env*` in the tree or history. The browser never
   calls a provider. Every public route refuses before it bills. Logs hold no visitor text. No private
   repository data beyond what spec §7 allows.
3. **Behavior (major).** `npm test`, `npm run lint`, `npm run build` pass. A behavior change has a test,
   committed failing first. Changes to the prompt, profile or adversarial set rerun the billed eval,
   and the result is recorded, failures included.
4. **Chain and clarity (minor).** Intent, spec and plan exist and are approved before the code, or say
   plainly that they were written after. Docs name files and fields that exist. Ethan can explain the
   change.

## Review pass: branch `finish-portfolio` against `origin/main` (515e16a), 2026-12-05

**Who reviewed:** the same coding agent (Claude) that wrote the changes. This is a self-review. It is
**not independent and not a human review**, and it does not satisfy the course's separate reviewing
agent or your code-owner approval. Get one of each before merging.

**How:** read the branch diff for `src/`, `tools/prompt.js` and `tools/sources.js`; ran tests, lint and
build; compared a headless browser pass of this branch and `main` with no API (`CHECKS.md`). No model
was called.

### Fixed during this pass

| Pass | Finding | Fix |
|---|---|---|
| 1 | `Redis` was listed as a skill on the strength of a co-founded project's stack line alone | Removed, with a test. Add it back if you did that work and say so in the profile |
| 3 | The year rails assume each experience and leadership id ends in a year; nothing checked it | Test added |

### Open, before `portfolio-final`

| Pass | Severity | Finding |
|---|---|---|
| 1 | blocker | Wright and MPI Microbenchmarks have no four-question annotation in the profile. `ANNOTATION.md` holds unconfirmed drafts. `npm test` shows both as `todo` |
| 1 | blocker | The assignment requires a public repository; this one was private on 2026-12-05 |
| 3 | ~~blocker~~ | The prompt, profile and adversarial set changed and no model has been run since. All recorded results are for older text. **Resolved 2026-12-08:** adversarial run 7 (M3, 35 / 35) and eval run 4 (both models, 22 / 22) on the current text, `CHECKS.md` |
| 2 | major | The deployment checks are incomplete, and the site key's credit limit is unconfirmed (`CHECKS.md`, "Deployment") |
| 4 | major | No pull request in this repository has a recorded review (#1 to #15 show zero), and the course asks for reviewed pull requests |
| 3 | major | The CI `eval` job passes without running when `EVAL_OPENROUTER_API_KEY` is unset, which it was |
| 4 | major | Not approved: `intent/abuse-guards.md`, `cited-sources.md`, `deploy.md`, `profile-honesty.md`, `finish-portfolio.md`; spec §17; the finishing plan. The abuse-guards and cited-sources plan sections have no approval line. Deploy and profile honesty plans were written after the fact |
| 4 | major | `CLAUDE.md` "Common mistakes" is empty (proposed text below; not applied) |
| 1 | check | `CHECKS.md` says a human read every answer in adversarial runs 3 to 5. Confirm that was you, or correct it |
| 1 | check | `skills` is only as good as its evidence rule: a name appears in a shipped entry. You decide whether each is something you can defend. It omits Python and Java, which no profile entry names |
| 1 | check | The annotation draft reports a likely measurement flaw in the MPI bandwidth test. Verify it in `mpi_bench.c` |
| 3 | minor | With skills in the profile, the model may cite a skill (no link) instead of the entry that shows it. Only a billed run can tell |
| 3 | minor | Scroll-and-highlight (`intent/scroll-to-source.md`, approved) is not built |
| 1 | minor | The fact bank has one entry; class year, major, availability and location were planned |
| 4 | minor | Spec compares M3 with Haiku 5.5, which is cheaper per token. The sheet asks for a cheap model against a stronger one; decide whether this meets it |
| 4 | minor | `DEPLOY.md` still says to merge two branches that are already merged. Pull requests #5 to #8 are still open and superseded |
| 3 | minor | A studio film added without `public/studio/<id>.jpg` now shows an empty image, where it used to be skipped |

**Update 2026-12-14:** every project now has its annotation, confirmed by Ethan in chat. The adversarial
set was rerun on the submitted text (run 9, 34 / 35, `CHECKS.md`). `scripts/live-check.mjs` passed; the
other open items above still stand unless `CHECKS.md` says otherwise.

**Update 2026-12-21:** Ethan approved every intent and the outstanding plan sections in chat, after the
work was merged; the late dates are left as they are. Pull requests #27 to #29 cover the grading
feedback. Still open: the key's credit limit, the CI eval's missing key, and independent review of the
pull requests.

### Not looked at

`voice/`, `api/`, the tool loop and the guards were not re-reviewed; this branch does not change them.
No screen reader, Safari or Firefox check.

## Additions to `CLAUDE.md`

Applied by a coding agent on 2026-12-21. Each item is something recorded in this repository's history.

- Do not state a fact about Ethan that the profile does not hold, and check entries against each other:
  it once said "native iOS app" beside a not-yet entry for native iOS, listed HPC as not-yet although
  he had written the MPI suite, and left the 2026 role's type unstated, so the model guessed (PR #15).
- Do not write a whole key-shaped string in a test; the gate's scan matches it (PR #14).
- After changing dependencies, check `npm ci` works: the lock file was once out of sync (fcc41c1).
- New server folders need Node globals in `eslint.config.js` (`voice/` produced 29 errors).
- Never log what a visitor typed or said. The voice route did until PR #11.
- Docs must name files that exist: spec and plan described `api/prompt.js` and `tests/` long after the
  code lived in `tools/`.
- Write the plan section before the code. Deploy and profile honesty merged without one.
