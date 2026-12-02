# Intent: deploy the site

## Goal
The portfolio is on a public URL with the chatbot working, and I can show in the defense that the
key never reaches a browser and the route cannot run up my bill.

## Who it is for
Visitors (recruiters, the instructor) and me, defending the deployment.

## Constraints
- Free tier. The key lives only in the host's secret store, and is its own OpenRouter key with a credit limit.
- No new dependency. The route's guards (`intent/abuse-guards.md`) are merged before the first deploy.

## Not in scope
A custom domain, analytics, and preview-deployment secrets beyond the production key.

## Success looks like
- `node scripts/live-check.mjs <url>` passes: no key, provider or model id in the page or its scripts; a question is answered; 400, 403, 405 and 429 where expected.
- The deployed hero answers a typed question, with its sources.

## Open questions
None.

**Approved by:** (pending: Ethan, on the pull request)
