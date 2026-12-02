# Deploying to Vercel

One-time setup, about ten minutes. Merge `abuse-guards` and `cited-sources` first (see `plan.md`).

1. **A key just for this site.** openrouter.ai/keys > Create key, name it `portfolio-site`, set a
   credit limit of $5. This is the hard cost cap; the code's daily cap is the soft one.
2. **Import the repo.** vercel.com/new > import `weambrossi/portfolio-website`. Framework: Vite
   (detected). Do not deploy yet.
3. **Environment variables** (Settings > Environment Variables, Production, mark each Sensitive):

   | Name | Value |
   |---|---|
   | `OPENROUTER_API_KEY` | the `portfolio-site` key |
   | `CHAT_DAILY_CAP_USD` | `1` |
   | `GITHUB_TOKEN`, `TRAYPAL_GITHUB_TOKEN` | the tokens from `.env.local`, if the commits tool should work live |

   Or from a terminal: `npx vercel link`, then `npx vercel env add OPENROUTER_API_KEY production`
   (paste when asked; nothing goes in shell history or the repo).
4. **Deploy:** click Deploy, or `npx vercel --prod`.
5. **Edge rate limit (Hobby):** Firewall > Rules: a rate-limit rule on paths `/api/chat` and
   `/api/voice`, for example 20 requests per minute per IP, action Log or Deny.
6. **Prove it:**
   ```bash
   node scripts/live-check.mjs https://<your-site>.vercel.app
   VOICE_URL=https://<your-site>.vercel.app python3 voice/test_browser.py
   git log -p | grep "sk-or"   # must print nothing
   ```
   Paste the output into `CHECKS.md` under "Deployment".
