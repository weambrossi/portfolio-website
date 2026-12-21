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

**Note, 2026-12-21:** the site now also has a custom domain, https://walterambrossi.com, added after this
was written. The key's credit limit is still unconfirmed (`CHECKS.md`, "Deployment").

**Approved by:** Ethan Ambrossi, 2026-12-21 (in chat), after the work was built and merged.
