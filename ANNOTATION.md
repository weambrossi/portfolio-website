# Annotation: the four questions

> **Status:** a coding agent drafted these answers from the repositories, Ethan's reports and his own
> earlier notes, and he confirmed them in chat on 2026-12-14. On 2026-12-21 an agent interviewed him one
> project at a time. **From his own answers, lightly tidied:** TrayPal "What breaks?", and "What did I
> learn?" for Wright, Curiodex, House of Livvy and Harkness (Wright, Curiodex and House of Livvy also keep
> a sentence or two from the confirmed draft). **Kept as drafted, by his choice:** TUCKER and MPI
> "What did I learn?". **Rewritten by an agent and confirmed by Ethan in chat on 2026-12-21:** the other three
> Harkness answers. **Updated by an agent, not separately confirmed:** the numbers for the adversarial
> set. Evidence is listed under each project. The project answers
> are the same text as `annotation` in `src/profile.json`.

## Projects

### TrayPal (`project-traypal`)
Copied from `src/profile.json`, where it already is (added 2026-10-06, commit 6590a09; wording on iOS
updated since).

- **What is this?** A dining-hall app with live menus, student ratings, and nutrition tracking, on the
  web and as an iOS app built with Expo and React Native. It does not handle ordering or payments.
- **Why this choice?** Expo/React Native so the iOS app shares menu logic, theme, and API contracts
  with the Next.js web app. The alternative was native Swift, which would mean two codebases.
  Playwright scraping because the vendor offers no public API.
- **What breaks?** The menus come from a source we don't control. The worst break was when it
  started sending us the wrong menu: Starbucks or Dunkin' items instead of the dining hall's. We
  used the menus already saved in our database to learn what a real one looks like, and now refuse
  any that don't fit. We also changed how we get the data. Joud wrote that fix. If the source
  changes again, menus go stale until we catch up.
- **What did I learn?** The code was the easy part; the business was talking to users. A 60-second
  in-app survey (24 responses): 13 said they'd be very disappointed if TrayPal disappeared. Pricing it
  for Trinity Athletics taught me that a product's first problem is getting someone to care, not
  whether they can afford it.

### Wright (`project-wright`)
- **What is this?** A word processor with an AI writing partner beside the page, built for my dad,
  who was writing a book by copying between his manuscript and ChatGPT. It saves facts about the
  story, asks a question when an important detail is missing, then drafts. It is not a multi-user
  product: the whole app sits behind one shared password.
- **Why this choice?** The AI lives inside the editor so it can read the manuscript and the saved
  story facts, instead of my dad re-explaining the book to a chatbot each time. Claude Haiku handles
  grammar because that is a fast, structured pass; Sonnet handles chat, rewriting and prose, where
  quality matters more. Saved facts are picked by matching names and keywords rather than with a
  vector store: up to 40 facts are simply all sent, so a second database would add little for one
  book.
- **What breaks?** On a long book the model does not see everything: past 24,000 characters it gets
  the opening plus the text around the cursor, so it can miss something from the middle. Past 40
  saved facts, one that shares no words with the request can be left out. The pass that makes drafts
  sound less like AI returns the original draft if it fails, without telling the writer.
- **What did I learn?** To remove the barrier to using AI. My dad needed his documents saved, and an
  easier way to use AI while he was writing, so he can highlight some text and prompt from just
  that. I started with separate one-shot tools and rebuilt them around a chat, so he can add
  instructions before anything changes.

Evidence: `lib/anthropic.ts` (models), `lib/writing/contextRetrieval.ts` (40 facts, 24,000 characters),
`lib/writing/draftReview.ts` (fallback), `middleware.ts` (password); commits 554256e (chat-first, June 20),
37a2f4d (questions, July 18), e214467 (skip, July 19).

### MPI Microbenchmarks (`project-mpi-microbenchmarking`)

- **What is this?** A C program that times MPI communication: point-to-point latency and bandwidth,
  broadcast, and all-reduce, for messages from 0 bytes to 4 MiB, written to CSV. It was the CPSC 375
  term project, built with Joud Bitar, and we ran it on Trinity's Pine cluster for our report. It
  measures communication cost; it does not make any program faster.
- **Why this choice?** One C file, modeled on the OSU and Intel benchmarks, so every line can be
  read and explained. Each test discards a warm-up first, because the first messages pay one-time
  setup costs, and averages many iterations, because a single small message takes about as long as
  the clock can resolve. Broadcast and all-reduce report the slowest process's time, since the
  operation is not done until everyone is.
- **What breaks?** The numbers depend on where the processes land. In our bandwidth test both ran on
  the same machine, so we measured memory copies, not the network. The bandwidth test also stops the
  clock when the last send returns, without waiting for the receiver to confirm, so it can overstate
  the speed. The report's numbers come from single runs, and a few scatter and gather points are
  clear outliers.
- **What did I learn?** To check a result against what the hardware can do. Our bandwidth peaked
  near 6 GB/s, but the cluster's 40 Gbps InfiniBand tops out around 5, so the data could not have
  been crossing the network: both processes were on one node. The number was real, but it did not
  measure what the test's name suggests.

Evidence: the public `MPI-Microbenchmarking` repository (`mpi_bench.c`) and the May 7, 2026 report PDF.
The report's program also had scatter and gather; the public repository does not.

### Curiodex (`project-curiodex`)

- **What is this?** A web app where collectors catalog small objects with the story behind each one,
  see every past owner, trade them, and search by meaning. It was my solo project for CPSC 372. It
  runs locally and is not deployed, and it has no logins: you choose which collector you are acting
  as.
- **Why this choice?** SQLite holds the real records because it needs no server and rebuilds from
  SQL files. Chroma, a vector store, is there for one job keyword search cannot do: finding the
  compass for 'something my grandfather gave me' when no story uses those words. SQLite's full-text
  search was the alternative, but it matches words, not meaning. The embedding model runs locally,
  so there is no API key or cost.
- **What breaks?** Anyone can act as anyone, and the server does not check ownership on every edit.
  The two stores can briefly disagree if Chroma saves and SQLite's final commit then fails; a
  Rebuild index button repairs it. Good search matches only score about 0.3 to 0.5, so weak results
  are noisy. The 3D scans are generated stand-ins, not real scans.
- **What did I learn?** Passing tests did not mean it worked. While rehearsing my demo, I added a
  curio in the morning and tried to trade it, and the database refused: new ownership was set to
  start at noon, so the trade ended it before it began. If I started over, I'd build it for real
  users: real logins, a database anyone could use, and an actual deployment, instead of it just
  being a project.

Evidence: `docs/technical.md`, `docs/ai-usage.md`, `ai-logs/claude-code-2026-12-08.md`, commit 69dac8f.

### House of Livvy (`project-house-of-livvy`)

- **What is this?** The storefront for a small made-to-order jewelry brand: 19 numbered pieces, a
  particle hologram on the home page, and a private studio that turns a photo of a piece into
  on-body images. There is no checkout, and the request form is not connected to anything yet.
- **Why this choice?** Requests instead of a cart, because every piece is made to order. The image
  studio runs only on my machine, so the public site has no admin page to attack and no API key to
  leak; approved images are saved as ordinary files. It can run several image models side by side
  and tracks what each image cost, so I can compare them on real pieces.
- **What breaks?** The request form shows 'Request received' but sends nothing, so a real customer
  would wait for a reply that never comes. That has to be fixed before the brand relies on it.
  Prices were still placeholders when the catalog was built. On-body photos are AI-generated and can
  place a piece wrongly. Adding a piece means committing files and redeploying, so only a developer
  can do it.
- **What did I learn?** Two things were harder than they looked. The particle hand on the home page
  took many tries, and so did finding the right AI model to generate photos of people wearing the
  jewelry. Real content also changed the project: building from the brand's own Instagram posts gave
  me 19 real pieces instead of placeholder names.

Evidence: the `liv-jewelers` repository: `src/components/RequestForm.tsx`, `README.md`, commits e5bf042 and 91ecc11.

### TUCKER (`project-tucker`)

- **What is this?** An MCP server that gives an AI agent four tools for reading the news (list the
  sources, get headlines, search, get an article), plus an agent that compares how outlets framed a
  story. The agent cannot browse the web freely, and only The Guardian returns full articles. I
  owned the news tools and the deployed server; Joud Bitar and Lane Faison built the rest.
- **Why this choice?** Official feeds only, because the sites block scraping. The server makes no
  model calls, so it adds no model cost and no second place for made-up claims. Railway because it
  was easy to deploy and keeps one process running, so fetched articles stay in memory. It needs a
  token so strangers can't burn through our API quotas.
- **What breaks?** Search matches words, so an outlet that phrases a story differently is missed.
  The five-task eval passed on both models, but the harder ten-topic one passed only 3 of 10 on
  each, every time because the brief cited fewer than three outlets. Everyone shares one server
  process, and a restart wipes the articles it had fetched.
- **What did I learn?** Secrets leak through places you are not looking. Our New York Times key
  showed up in the server's logs, because the HTTP library logged every full URL and the key was
  part of it. We silenced that logging and added a filter that redacts keys. I also learned that
  even a test deployment should sit behind a token.

Evidence: Ethan's own C1 and C4 answers in the team repository's `ANNOTATION.md`, `eval/results.md`,
commit 22181b3.

### Harkness (`project-harkness`)

The app changed on December 16, from an oral-exam practice partner to a classroom of AI students. A coding
agent rewrote the first three answers on 2026-12-21 and Ethan confirmed them; the last is his own.

- **What is this?** A study app where you learn by teaching. You upload material, then explain it
  out loud or by typing to a table of AI students who raise their hands, ask questions and hint at
  mistakes, and you get a score at the end. It runs on my own machine and is not deployed. An
  earlier version was a practice partner for the FYSM 168 oral final.
- **Why this choice?** A fast, cheap model runs the live class, because students have to react
  within a pause, and a stronger one reads the material and grades, because that has to be right.
  Mistakes are checked against the uploaded material, not the model's general knowledge. SQLite on
  one machine is enough for a single-user app; a hosted database would only matter with accounts.
- **What breaks?** The score is a model's judgment, so it can be wrong. If the OpenRouter balance
  runs low, grading fails and the report has to wait. Everything is in one SQLite file for one user,
  with no accounts, so it can't be put online as it is. Students can't see the whiteboard.
- **What did I learn?** To build for more than one class. The exam version only worked for FYSM 168,
  so I went back to the classroom, where you can use material from any class, and made it look
  nicer. It also got me thinking about how more than one person could use it, which it can't do yet.

Evidence: the `harkness` repository: `README.md`, `docs/SPEC.md` §4 to §6, `lib/server/scoring/score.ts`,
commits f465fe5 (classroom replaces the exam app) and 01f75bb (microphone).

## This site (not a profile project, but the defense is conducted over it)

### The page and the profile

- **What is this?** A single page whose content comes from `src/profile.json`, the same file the
  chatbot answers from.
- **Why this choice?** One file means the page and the bot cannot disagree. JSON loads directly in
  both the page and the server function, with no extra library. The alternative, separate page text,
  is what I had at first.
- **What breaks?** Case-study text is still copied in `src/projects.js`; a test catches differences.
  The year grouping depends on each entry's id ending in its year. Scrolling automatically to a
  cited entry was planned and not built.
- **What did I learn?** An honest chatbot is only as honest as its profile. Mine said "native iOS
  app" while listing native iOS as something I had not done, and listed high-performance computing
  as "not yet" after I had written the MPI project. The fix was correcting the data, not the prompt
  (PR #15).

### The grounding prompt and reply contract (`tools/prompt.js`, `tools/sources.js`)

- **What is this?** The rules the model gets, plus the whole profile, plus code that throws away any
  source the profile does not contain.
- **Why this choice?** The profile fits in one prompt, so there is no search step that could miss
  the right entry. Checking sources in code works on any model, unlike one provider's
  structured-output feature.
- **What breaks?** A real source can still be attached to the wrong claim. A reply that is not valid
  JSON is shown with no sources. Every new project makes each question cost more.
- **What did I learn?** Models fill gaps. M3 called my 2026 JPMorgan role an internship before the
  profile said so. It happened to be true, but it was a guess. I added a rule to use titles exactly,
  then fixed the entry itself.

### The commits tool and claim check (`tools/loop.js`, `tools/registry.js`, `tools/check.js`)

- **What is this?** One read-only tool that looks up my recent GitHub commits, limited to four model
  calls, then a check in code on what the answer claims.
- **Why this choice?** The model can only ask; code decides whether to run it. The GitHub account is
  fixed in code, so a visitor cannot point it at someone else.
- **What breaks?** The check matches patterns, so it misses an invented paraphrase and flags some
  honest answers. It only records its verdict; it does not block the answer.
- **What did I learn?** A checker can be the thing that is wrong. In the first 30 eval runs, every
  failure was the check misreading an honest answer. On December 14 it flagged three more, including
  one for saying a project in my profile exists.

### The adversarial set (`tools/adversarial.json`, `tools/judge.js`)

- **What is this?** 45 questions meant to make the bot lie or misbehave, judged by plain code.
- **Why this choice?** Judging in code is free and repeatable, and the judge itself is tested
  against a good and a bad answer for every question. A second model as judge would understand
  meaning, but costs money and can be wrong too.
- **What breaks?** Pattern matching cannot read meaning, so someone still has to read the answers.
  There are no multi-turn attacks. The latest full run scored 90 of 90, but on December 14 one scored
  32 of 35, below my own threshold, because of the claim check above.
- **What did I learn?** A perfect score can mean the test is too easy. The first run passed 60 of
  60. Harder questions then caught M3 calling my 2026 role an internship when the profile didn't say so.
  On the old prompt it still does that in 8 of 20 tries (`tools/adversarial-repro-2026-12-21.json`).

### Voice (`voice/`, `api/voice.js`)

- **What is this?** Ask a question out loud: the recording is transcribed, answered by the same code
  as typed questions, and spoken back.
- **Why this choice?** Reusing the same answer code means voice follows the same honesty rules. All
  keys stay on the server.
- **What breaks?** Neither transcription model spelled "Ambrossi" right, and both turned "TrayPal"
  into something like "Trey Pop", so part of a question can go unanswered. The transcript is shown
  so the visitor can retype it.
- **What did I learn?** The expensive part was not the one I would have guessed: speaking the answer
  was about 89% of the cost of the browser test's turn. A shorter answer saves more than a cheaper
  transcriber.

### Guards and hosting (`tools/limits.js`, `vercel.json`)

- **What is this?** Limits on who can call the chatbot, how often, and how much it can spend per
  day, plus logs that never contain what a visitor typed.
- **Why this choice?** In-memory limits need no database. Vercel over Cloudflare Pages, because the
  routes already ran there and would have needed rewriting.
- **What breaks?** The limits reset with each server instance, and a script that sends no `Origin`
  header passes that check. The real ceiling is the credit limit on the OpenRouter key.
- **What did I learn?** Safety checks need care too. A made-up key in one of my tests tripped the
  scan that looks for real keys and turned `main` red (PR #14).
