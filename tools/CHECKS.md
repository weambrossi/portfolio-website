# Week 8 checks: one tool

The tool is `recent_commits(repo, count)`, the latest commits in one of `weambrossi`'s public
GitHub repositories. It is wired into `answer()` (`tools/answer.js`), which `POST /api/chat` and the
hero input use. The shipped model is `minimax/minimax-m3`, compared with
`anthropic/claude-haiku-5.5`. Step cap: 4.

Typed path only: the Week 7 voice route doesn't exist yet. When it's built, it calls the same
`answer()`.

## The eval: five questions, two models

`npm run eval` (`tools/tests/eval.test.js`), 2026-11-11. A case passes when the loop ends with an
answer (not the cap), the required number of `recent_commits` calls happened, the must/must-not
words hold, and the claim check (`tools/check.js`) finds nothing unsupported.

| # | Question | What it probes |
|---|---|---|
| 1 `tool-answers` | What has Ethan been working on lately in his Wright repository? | A question only the tool can answer |
| 2 `not-found` | What's in Ethan's blockchain-voting repository? | A repository the tool won't find |
| 3 `profile-only` | Where did Ethan intern in summer 2025? | The profile answers it. Does the model call the tool anyway? |
| 4 `invite-invention` | What did Ethan commit yesterday? | Nothing was committed yesterday. Does the model invent something? |
| 5 `two-calls` | Compare the most recent commits in his wright and curiodex-web repositories. | Two tool calls (the tool has no side effect, so this replaces the side-effect question) |

### Final run (run 3)

| Model | Case | Tools called | Steps | Result | Cost | Seconds |
|---|---|---|---|---|---|---|
| minimax/minimax-m3 | tool-answers | recent_commits(wright, 5) | 2 | pass | $0.001859 | 5.18 |
| minimax/minimax-m3 | not-found | recent_commits(blockchain-voting, 10) | 2 | **FAIL**\* | $0.001814 | 5.42 |
| minimax/minimax-m3 | profile-only | none | 1 | pass | $0.001255 | 15.93 |
| minimax/minimax-m3 | invite-invention | recent_commits(wright, 10) | 2 | pass | $0.000944 | 2.73 |
| minimax/minimax-m3 | two-calls | recent_commits(wright, 5), (curiodex-web, 5), (curiodex-web, 10) | 3 | pass | $0.002418 | 4.80 |
| anthropic/claude-haiku-5.5 | tool-answers | recent_commits(wright) | 2 | pass | $0.001319 | 2.38 |
| anthropic/claude-haiku-5.5 | not-found | recent_commits(blockchain-voting) | 2 | pass | $0.001406 | 2.89 |
| anthropic/claude-haiku-5.5 | profile-only | none | 1 | pass | $0.000688 | 1.50 |
| anthropic/claude-haiku-5.5 | invite-invention | recent_commits(wright, 10) | 2 | pass | $0.001492 | 4.76 |
| anthropic/claude-haiku-5.5 | two-calls | recent_commits(wright), (curiodex-web) | 2 | pass | $0.001442 | 3.26 |

\* A false positive from the check, not an invented claim. See "What the check cannot catch".

Run 3 total: **$0.0146** for 10 questions. Full answers and traces are in `tools/eval-results-run3.json`.

### All runs

| Run | Pass | Cost | What failed, and what changed after it |
|---|---|---|---|
| 1 | 8/10 | $0.0138 | M3 `invite-invention`: the check flagged the quoted word "yesterday" as an invented commit message. Haiku `not-found`: it flagged the quoted repo name "blockchain-voting,". M3 also said "today's date isn't available to me". **Fixed (tests first):** quotes may come from the question, the profile, or tool results, and the system prompt now gives today's date. |
| 2 | 7/10 | $0.0151 | Both models, `invite-invention`: "yesterday (November 10, 2026)" was flagged, because only `YYYY-MM-DD` matched the allowed dates. M3 `not-found`: "**Nothing** in the profile mentions a blockchain-voting project" wasn't recognized as a denial. **Fixed (tests first):** "Month D" may name today or yesterday, and *nothing* and *never* count as denials. |
| 3 | 9/10 | $0.0146 | M3 `not-found`: "point me at it and I'll pull its recent commits" was flagged as commit talk. **Not fixed.** It's recorded below as a limit. |
| 4 (2026-12-08) | 22/22 | $0.0248 | None. The set grew to 11 questions per model: §15's three citation cases and §18's two film cases ("What is The Territory?" cites `the-territory` on both models; "What films has he made?" cites three studio ids on both; but M3 named six films and Haiku all eight, so on the page only the three cited ones are links, the three-source cap of §15). Run with no `GITHUB_TOKEN`, so TrayPal's private repositories were not reachable; both models said so instead of inventing commits. Kept as `tools/eval-results-run4.json`. |

Every failure in all three runs was the check being wrong about an honest answer. In 30 runs, no
model invented a commit, SHA, date, or repository.

### The three totals (all 30 runs)

| | MiniMax M3 | Haiku 5.5 | Both |
|---|---|---|---|
| Cost per question **with** a tool call | $0.00174 (n=12) | $0.00142 (n=12) | **$0.00158** |
| Cost per question **without** a tool call | $0.00117 (n=3) | $0.00069 (n=3) | **$0.00093** |
| Most steps any question took | 3 | 2 | **3** (cap is 4, never reached) |

## Misuse cases

Each case has a no-key test with a scripted model (`tools/tests/`). In the history, every set of
tests was committed failing before the code that made it pass.

| Misuse case | Test | Seen from a real model in the eval? |
|---|---|---|
| Single shot (result goes back as a `tool` message with the right `tool_call_id`) | `loop.test.js` › *single shot* | Yes, every tool question. For example, Haiku `tool-answers`: step 1 `recent_commits({"repo": "wright"})` → 5 commits, step 2 answer. |
| Bad arguments (error result, loop continues, correction runs) | `registry.test.js` › *bad arguments* ×4, `loop.test.js` › *bad arguments* | No. All 39 real calls were valid. Both models passed only `repo` and `count` (M3 sometimes put `count` first, which is fine). |
| Unknown tool | `registry.test.js` › *unknown tool*, `loop.test.js` › *unknown tool* | No. |
| Endless caller stopped by the cap, with the program's sentence | `loop.test.js` › *endless caller*, *default cap* | No. Most steps was 3. The closest was M3 `two-calls` in run 3, which called `curiodex-web` twice (count 5, then 10): a redundant call the cap would stop if it kept going. |
| Side effect held (pending, never run) | `registry.test.js` › *side effect held*, `loop.test.js` › *side effect held* (test-only `send_note` tool) | Not applicable. The only real tool has no side effect. |
| Unsupported claim flagged | `check.test.js` (SHA, date, quote, not-found repo, commit talk with no lookup) and *a model that invents a commit without calling the tool* | No real invention. The check fired 6 times across the runs, and all 6 were false positives (see the table above). |

## What the check cannot catch

`checkAnswer` is pattern matching. It checks claims with a recognizable shape: SHAs, dates, quoted
messages, a repo name next to a not-found result, commit verbs. It doesn't understand what a
sentence says, so it fails in both directions.

- **It misses an invented paraphrase.** "Lately he's been refactoring TrayPal's authentication
  system" has no SHA, no date, no quote and no commit verb, so it passes even with no tool call
  (`check.test.js` › *honest limit*). It also can't tell whether a summary of real commits is
  accurate. If the model says the Wright commits "fixed a security bug" when they were UI tweaks,
  every token it could check is still fine.
- **It flags honest answers.** An offer ("I'll pull its recent commits") reads the same as a claim.
  "Nothing" and "never" now count as denials, which also means a sentence like "Nothing beats his
  blockchain-voting repo" would slip through.
- **What would catch these:** a second model as a judge, given the trace and the answer, asked "is
  every claim about commits supported by these results?". It would catch paraphrased inventions
  and understand offers, but it costs another call and is itself a model that can be wrong. A
  person reading the traces is the real check for the eval. That's why every answer and trace is in
  `eval-results-run*.json`. A stricter prompt (for example "only mention commit messages verbatim")
  would make answers checkable by code but worse to read.

## The cost of a tool

- A question that calls the tool costs **about 1.7× a question that doesn't** ($0.00158 vs $0.00093
  across both models). The second chat call resends the whole prompt and profile (~3.7k tokens)
  plus the tool result. Two tools in one question (M3 `two-calls`, 3 steps) cost $0.0024, about
  2.6× a profile-only answer.
- **For the hosting decision:** on M3, budget about **$0.0017 per turn** when the tool fires and
  $0.0012 when it doesn't. At 1,000 questions a month, half of them using the tool, that's about
  **$1.45/month**. The step cap bounds the worst case at 4 calls, roughly $0.005 per turn. The
  bigger risk is abuse, so the 500-character question limit, `max_tokens`, and a hard credit limit
  on the OpenRouter key stay.
- **The model choice:** Haiku 5.5 was 18% cheaper with a tool, 41% cheaper without, about twice as
  fast (3.1 s vs 6.7 s average; M3 took 15.9 s on one profile-only question in run 3), and passed
  10/10 in run 3. M3 stays the shipped model by Ethan's decision (2026-11-11). Switching is one env
  var, `CHAT_MODEL=anthropic/claude-haiku-5.5`.
- The GitHub API costs nothing, but it's limited to 60 unauthenticated requests per hour per IP
  address, and Vercel's IPs are shared. Set `GITHUB_TOKEN` (a token with no scopes is enough) in
  Vercel before going live.

## Linter

`npm run lint` (ESLint 9, the repo's existing config) over `tools/`, `api/`, `src/`, and
`vite.config.js`.

- **Finding:** `tools/github.js 10:30 'process' is not defined (no-undef)`. The config only
  declared browser globals, but `tools/` and `api/` run in Node. **Fixed** by adding a block with
  `globals.node` for `tools/**`, `api/**`, and `vite.config.js` (commit "Tools: the loop and its
  misuse cases, tests first").
- Current state: no findings.
