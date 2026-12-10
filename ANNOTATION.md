# Annotation: the four questions

> **DRAFT. Written by a coding agent on 2026-12-05. Ethan has not confirmed any of it.**
> The Comprehension Defense asks these four questions, so rewrite every answer in your own words and
> delete what you cannot explain out loud. Everything below comes from this repository, the public
> `wright`, `MPI-Microbenchmarking` and `liv-jewelers` repositories, the local `curiodex` and TUCKER
> repositories, and your own `CPSC-415/annotation-notes-ethan.md`. Curiodex, House of Livvy and TUCKER
> were drafted on 2026-12-08. `TODO (only you)` marks what no file can answer.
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

### Curiodex (`project-curiodex`)
Drafted 2026-12-08 from the case study and the `curiodex` repository (`README.md`,
`docs/technical.md`).

- **What is this?** DRAFT. A web app where collectors catalog small objects with the story behind
  each, keep every object's full ownership history, trade them, and search the collection by meaning.
  A solo project for CPSC 372 Database Fundamentals. It runs locally and is not deployed, and it has
  no logins: an "Acting as" choice picks the collector.
- **Why this choice?** DRAFT, from `docs/technical.md`, "Technology choices".
  - SQLite as the system of record: nothing to install or run, one file rebuilt from the SQL files.
  - Chroma with all-MiniLM-L6-v2 as the second store: runs in-process on a CPU, no server, no API
    key, no PyTorch.
  - Chroma is written inside the same SQLite transaction, before `COMMIT`, so a failed Chroma write
    rolls the curio back.
  - FastAPI so validation lives in one place and every error reaches the page as a sentence.
  - TODO (only you): what you considered instead of a vector store (SQLite full-text search?), and
    why the "search by meaning" feature was worth a second store at all.
- **What breaks?** DRAFT, from "Known limitations"; check each.
  - The two stores can disagree in one case: Chroma succeeds and SQLite's `COMMIT` then fails, so the
    index is briefly ahead until **Rebuild index** is run. The case study says "a curio exists in one
    store only if it exists in both", which is true except in this gap: be ready to explain it.
  - No accounts. The server checks accept, decline and withdraw against the acting collector, but
    other edits are not checked, so anyone can act as anyone.
  - Search quality depends on a small model: good matches score only 0.3 to 0.5, and ranking among
    weak matches is noisy.
  - Scans are generated stand-in models; the app records a path but does not upload files.
  - ONNX Runtime has no wheels for Python 3.15, so setup needs 3.14 or earlier.
- **What did I learn?** TODO (only you). Candidate material: the trade-accept transaction (re-check
  ownership, close and reopen ownership records, clear showcases and wishlists, withdraw other offers,
  update Chroma) and the two tests that force a step to fail and check nothing was written. The
  AI session logs are in `ai-logs/`.

### House of Livvy (`project-house-of-livvy`)
Drafted 2026-12-08 from the case study and the public `liv-jewelers` repository.

- **What is this?** DRAFT. The storefront for a small made-to-order fine-jewelry brand: a gallery-style
  site with 19 numbered pieces, a three.js particle hologram on the home page, and a studio on the
  developer's machine that turns a photo of a piece into on-body shots through OpenRouter image models.
  It takes requests, not payments.
- **Why this choice?** DRAFT.
  - Orders by request instead of a checkout, because every piece is made to order (case study).
  - The studio runs only in dev, so the site has no admin route and no model key in production;
    approved images are committed and deployed as static files (`README.md`, "Admin studio").
  - Several image models side by side, with cost tracked per generation, so the choice of model is
    made on real shots.
  - The direction came from studying eight jewelry sites (`docs/design-brief.md`).
  - TODO (only you): why Next.js for a site this size, and why a particle hologram rather than a photo.
- **What breaks?** DRAFT; check each before the defense.
  - **The request form sends nothing.** `src/components/RequestForm.tsx` only sets `sent` to true and
    shows "Request received. We reply within two business days…". A customer who uses it on the live
    site is told the brand will reply, and the brand never sees the request. The contact and newsletter
    forms are the same (`README.md`, "Placeholders still in the site"). Fix it or say so in the profile.
  - The README is out of date: it describes 12 pieces, `[Name]` placeholders and a checkout stub, while
    `data/catalog.json` has 19 entries and the site takes requests.
  - The on-body shots are generated, not photographed; each is marked "Digitally styled", and a shot
    can misplace or distort a piece (the "Center the middle-finger ring" commit fixed one case on the
    hologram).
  - Publishing means committing images and redeploying, so only the developer can add a piece.
- **What did I learn?** TODO (only you). Candidate material: building the catalog from the brand's
  Instagram instead of waiting for product photos, and comparing image models on cost and quality.

### TUCKER (`project-tucker`)
Drafted 2026-12-08 from the case study and your own notes in
`CPSC-415/annotation-notes-ethan.md` (components C1, news tools, and C4, the deployed server). The
team's `ANNOTATION.md` still has TODO for both of your components, so this answer can serve there too.

- **What is this?** DRAFT. An MCP server with four read-only news tools (`list_sources`,
  `get_headlines`, `search_news`, `get_article`) over the official feeds and APIs of Bloomberg, CNBC,
  The New York Times and The Guardian, plus an agent that writes a sourced briefing comparing how each
  outlet framed a story. A team of three; I owned the news tools and the deployed server on Railway.
  The server makes no model calls.
- **Why this choice?** DRAFT, from your notes.
  - Official feeds and APIs only: Bloomberg pages return 403 and a captcha, and Bloomberg's and CNBC's
    robots.txt block AI agents.
  - No model in the server. Rejected: a summarizing tool on a cheap model, which would cost money and
    add a second place for unsupported claims.
  - A session cache of returned article ids, so later tools refuse ids the model made up.
  - Python rather than TypeScript: the TypeScript MCP SDK is more mature, but the agent loop would be
    split across two languages.
  - Railway for the deployed server: a long-running process keeps the cache between requests. Rejected:
    Vercel (per-request functions, read-only file system) and Cloudflare Python Workers.
  - Bearer token and a rate cap, because the NYT and Guardian quotas are the server's only spend.
  - Dropped the Wall Street Journal: its feeds stopped updating in January 2025.
- **What breaks?** DRAFT, from your notes.
  - Only The Guardian gives full text; Bloomberg, CNBC and Google News give headlines or summaries, so
    briefs often rest on summaries.
  - RSS "search" is a word filter over a few sections; a phrasing mismatch finds nothing.
  - Replay keys searches on the exact query URL, so a model that rewords a topic gets "not recorded".
    This caused three eval failures; the fix on `replay-search-ethan` is not merged.
  - The deployed server is one process: the cache and citations are shared by every caller, lost on
    restart, and the rate limit is global, so one caller can use up everyone's quota.
- **What did I learn?** TODO (only you). Candidate material from your notes: httpx logged every request
  URL at INFO, so the live NYT key reached Claude Code's MCP log (`22181b3`); the NYT API no longer
  sent `lead_paragraph`, which only a live recording showed (`c26df27`); and `DEPLOY.md` documented an
  `--url` flag that did not exist (`241c36e`).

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
