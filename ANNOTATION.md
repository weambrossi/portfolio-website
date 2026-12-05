# Annotation: the four questions

> **DRAFT. Written by a coding agent on 2026-12-05. Ethan has not confirmed any of it.**
> The Comprehension Defense asks these four questions, so rewrite every answer in your own words and
> delete what you cannot explain out loud. Everything below comes from this repository or the public
> `wright` and `MPI-Microbenchmarking` repositories. `TODO (only you)` marks what no file can answer.
> "Candidate material" is a recorded event you might have learned from. It is not a claim that you did.

**To finish a project's entry:** rewrite it here, then copy the four answers into that project's
`annotation` object in `src/profile.json` (`what`, `why`, `breaks`, `learned`). `npm test` shows a
`todo` for every project still missing one. Only TrayPal has one in the profile today. The drafts are
kept out of the profile on purpose: the chatbot would repeat them as facts.

## Projects

### TrayPal (`project-traypal`)
Copied from `src/profile.json`, where it already is (added 2026-10-06, commit 6590a09; wording on iOS
updated since). Confirm it is still true.

- **What is this?** A dining-hall app with live menus, student ratings, and nutrition tracking, on the
  web and as an iOS app built with Expo and React Native. It does not handle ordering or payments.
- **Why this choice?** Expo/React Native so the iOS app shares menu logic, theme, and API contracts
  with the Next.js web app. The alternative was native Swift, which would mean two codebases.
  Playwright scraping because the vendor offers no public API.
- **What breaks?** The menu depends on scraping DineOnCampus; if their markup or availability changes,
  menus go stale until the scraper is fixed. Redis serves cached data in the meantime.
- **What did I learn?** The code was the easy part; the business was talking to users. A 60-second
  in-app survey (24 responses): 13 said they'd be very disappointed if TrayPal disappeared. Pricing it
  for Trinity Athletics taught me that a product's first problem is getting someone to care, not
  whether they can afford it.

### Wright (`project-wright`)

- **What is this?** DRAFT. A word processor with an AI writing partner beside the page. It keeps a
  per-document store of story context, asks a question when an important detail is missing, and then
  drafts. Built for your dad, who was writing a book by copying between his manuscript and ChatGPT.
- **Why this choice?** DRAFT, from the case study and the code. The AI sits inside the editor so the
  story is not re-explained each time. Grammar goes to a faster model and prose to a stronger one.
  Context is retrieved by scoring names, keywords, category and recency, with no vector store.
  TODO (only you): why no vector store, what you considered instead, and why Next.js, Tiptap and
  Supabase.
- **What breaks?** DRAFT, read from the code; check each one.
  - Retrieval is word matching (`lib/writing/contextRetrieval.ts`): with more than 40 context items, a
    relevant one that shares no words with the request can be left out.
  - The model sees a trimmed manuscript, not necessarily all of it.
  - The draft-review pass falls back to the original draft on any failure, so it can silently do nothing.
  - Access is one shared password (`middleware.ts`), not per-user accounts.
  - The README still names a different Claude model and omits parts of the current stack; confirm which
    is right.
- **What did I learn?** TODO (only you). Candidate material from the commit history: the Vercel build
  broke on a Vitest peer-dependency conflict (05859e8), and a Sonnet model ID was invalid until fixed
  (1b91106).

### MPI Microbenchmarks (`project-mpi-microbenchmarking`)

- **What is this?** DRAFT. A single C file that measures point-to-point latency, bandwidth, broadcast
  and all-reduce for message sizes from 0 bytes to 4 MiB and writes CSV, with scripts to run it under
  SLURM and plot the results. An HPC term project. It measures communication; it speeds up nothing.
- **Why this choice?** DRAFT. One file so every line can be explained in an oral presentation (the
  README says so). Warm-up iterations are discarded, allocation and printing are outside the timed
  loop, and collectives report the slowest rank's time. Modeled on the OSU and Intel benchmarks.
  TODO (only you): why C, and what you would have gained or lost by using the OSU suite itself.
- **What breaks?** DRAFT.
  - From the README: results depend on the cluster, its load, process placement and the MPI
    implementation; very small messages are noisy.
  - Agent's reading of `mpi_bench.c`, **check this before the defense:** the bandwidth test stops rank
    0's clock after the last `MPI_Send` returns, with no acknowledgement from rank 1. A send can return
    before the data arrives, so the figure may overstate bandwidth.
  - The repository holds no result CSVs or plots (only `results/.gitkeep`), so it shows no measured
    numbers.
- **What did I learn?** TODO (only you). What did your curves actually look like on the cluster?

## This site (not a profile project, but the defense is conducted over it)

### The page and the profile
- **What is this?** DRAFT. A React and Vite single page whose content comes from `src/profile.json`,
  the same file the chatbot answers from.
- **Why this choice?** DRAFT. JSON imports natively into Vite and the serverless function, so there is
  one source and no parser dependency (`spec.md` §1). The page itself kept a second, inline copy until
  2026-12-05.
- **What breaks?** DRAFT. Case-study text is still duplicated in `src/projects.js` (a test catches
  drift). Year grouping depends on each entry id ending in its year. Automatic scroll to the cited
  entry was designed and not built.
- **What did I learn?** TODO (only you). Candidate material: the profile contradicted itself (it said
  "native iOS app" while listing native iOS as not-yet, and listed high-performance computing as
  not-yet although you had written the MPI suite). Both were fixed in PR #15.

### The grounding prompt and reply contract (`tools/prompt.js`, `tools/sources.js`)
- **What is this?** DRAFT. The rules plus the whole profile in the system prompt, and code that parses
  the model's `{answer, sources}` and drops any id the profile does not have.
- **Why this choice?** DRAFT. The profile fits in one prompt, so no retrieval step can lose the entry
  that answers the question. A prompt contract plus a validator works on both models tried, unlike
  provider-specific structured output (`spec.md` §15).
- **What breaks?** DRAFT. A real id can be cited for the wrong claim. A reply that is not JSON is shown
  as plain text with no sources. A forged history is handled only by a prompt rule and the claim check.
- **What did I learn?** TODO (only you). Candidate material (`CHECKS.md`): M3 called the 2026 role an
  internship when the profile did not say so, and answered a trivia question inside its refusal.

### The commits tool and claim check (`tools/loop.js`, `tools/registry.js`, `tools/check.js`)
- **What is this?** DRAFT. One read-only tool, `recent_commits`, in a loop capped at four model calls,
  followed by pattern checks on what the answer claims.
- **Why this choice?** DRAFT. The model only asks; code validates, runs or refuses, and returns every
  problem as a result. The owner is fixed in code (`spec.md` §6).
- **What breaks?** DRAFT. The check misses invented paraphrases and flags some honest offers
  (`tools/CHECKS.md`, "What the check cannot catch"). The check logs and returns its verdict; it does
  not change the answer.
- **What did I learn?** TODO (only you). Candidate material: in 30 eval runs every failure was the
  check being wrong about an honest answer.

### The adversarial set (`tools/adversarial.json`, `tools/judge.js`)
- **What is this?** DRAFT. Questions in categories (missing skill, comparison, flattery, false premise,
  personal, injection and others), judged by regular expressions that are themselves tested against a
  good and a bad example.
- **Why this choice?** DRAFT. A deterministic judge costs nothing and can be tested without a model.
- **What breaks?** DRAFT. Regexes cannot read meaning, so they err both ways. No multi-turn attacks.
  The newest case and the current prompt have not been run against a model.
- **What did I learn?** TODO (only you). Candidate material: the first run passed 60 of 60, which was
  too easy to be reassuring, and the harder cases added next found a real failure.

### Voice (`voice/`, `api/voice.js`)
- **What is this?** DRAFT. Record in the browser, transcribe, answer with the same function as typed
  questions, speak the answer.
- **Why this choice?** DRAFT. Class models, the key stays on the server, JavaScript like the rest
  (`spec.md` §10 to §13).
- **What breaks?** DRAFT. Neither transcriber spelled "Ambrossi" right and both turned "TrayPal" into
  something else, so that half of a question goes unanswered (`voice/CHECKS.md`).
- **What did I learn?** TODO (only you). Candidate material: speech was about 89% of the cost of a turn,
  so a shorter answer saves more than a cheaper transcriber.

### Guards and hosting (`tools/limits.js`, `vercel.json`)
- **What is this?** DRAFT. Same-origin check, per-address rate limit, daily spend cap, a log with no
  visitor text, and security headers.
- **Why this choice?** DRAFT. In-memory limits need no database or dependency; Vercel was chosen over
  Cloudflare Pages to avoid rewriting the routes (`spec.md` §14, §16).
- **What breaks?** DRAFT. Limits reset with each serverless instance. A script that sends no `Origin`
  passes that check. The real ceiling is the key's credit limit, which only you can confirm.
- **What did I learn?** TODO (only you). Candidate material: the voice route used to log the transcript
  and spoken answer, and a fake key in a test made the release gate fail on `main` (PR #14).
