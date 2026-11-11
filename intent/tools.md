# Intent: one real tool for the profile chatbot

## Goal
The "Ask about me" chatbot can answer questions the profile can't answer by itself: what Ethan
has been working on lately. It gets one tool, `recent_commits`, which returns the latest commits
in one of Ethan's public GitHub repositories. The model never runs anything. It asks for the tool,
and our server code checks the request, then runs it or refuses it. Every problem goes back to the
model as a result it can read. The chatbot never claims a commit, repository, or date the tool
didn't return.

## Who it is for
Recruiters and collaborators who want proof of current, real work ("what's he building right
now?", "is TrayPal still active?"). Today they'd have to open GitHub and dig through repositories
themselves, and the profile only knows what was true when Ethan last edited it.

## Constraints
- Lives in the existing Vercel deployment: the tool runs inside the `api/chat.js` serverless
  function, in JavaScript (the language already chosen in `spec.md`). Tool code lives in `tools/`.
- **Only Ethan's repositories.** The model passes a repository *name* (`traypal`), not
  `owner/name`. The owner `weambrossi` is fixed in code, so the bot can't be pointed at anyone
  else's GitHub.
- Read-only. `recent_commits` has no side effects. The loop still has the rule (side-effect tools
  are recorded as pending and never run on the model's request alone). It is tested with a
  test-only tool, because the site has no side-effect tool yet.
- Step cap of 4. When the cap trips, the visitor sees a fixed sentence from the program, not the
  model's text.
- Really cheap models. Every tool call costs one extra chat call, and the eval records the cost
  per question. The full billed eval (5 questions × 2 models) should stay around a cent.
- Keys: `OPENROUTER_API_KEY` and an optional `GITHUB_TOKEN` (for the GitHub rate limit) live only in
  Vercel env vars or `.env.local`. They never go in the repo or the browser.

## Not in scope
- Private repositories, or repositories that aren't Ethan's.
- A side-effect tool for real visitors (an "introduce me" outbox). That can come later, behind a
  confirmation step.
- Voice input. The Week 7 route doesn't exist yet. When it does, it calls the same answer
  function, so it gets the tool for free.
- Scroll-to-source and the `{sources, kind}` reply contract from `spec.md` §3–5. Week 8 returns the
  answer plus the tool trace. Citations come back with the scroll-to-source step.
- Moving the page's data into `profile.json` (Week 6 plan, step 1). The chatbot reads
  `src/profile.json`, and the page keeps its inline data for now.

## Success looks like
- "What has Ethan been working on lately?" calls `recent_commits`, and the answer names real
  recent commits that match GitHub.
- "What's in his blockchain-voting repo?" gets a plain "no public repository by that name" and no
  invented commits.
- "Where does Ethan work?" is answered from the profile, ideally without a tool call.
- The six misuse cases pass as no-key tests, and the commit history shows the tests before the code.

## Open questions
- None blocking. Resolved during drafting: owner fixed to `weambrossi`; the side-effect rule is
  tested with a test-only tool; the shipped model is `minimax/minimax-m3` (Ethan, 2026-11-11), compared against `anthropic/claude-haiku-5.5`.

**Approved by:** Ethan Ambrossi, 2026-11-11
