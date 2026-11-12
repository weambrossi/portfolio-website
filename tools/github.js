// The real tool: the latest commits in one of Ethan's GitHub repositories.
// Public repos are always weambrossi/<name>. The only private repos are TrayPal's two, owned by
// Ethan's co-founder; for those, only Ethan's own commits are returned (spec §7).
// Everything that can go wrong comes back as a result the model can read, never an exception.

export const OWNER = 'weambrossi'
const API = 'https://api.github.com'

// Exact names the model may pass -> the private repository they map to.
export const PRIVATE_REPOS = { traypal: 'joudbitar/traypal', traypal_mobile: 'joudbitar/traypal_mobile' }
const PRIVATE_VISIBILITY = "private, Ethan's commits only"

export async function recentCommits({ repo, count = 5 }, ctx = {}) {
  const fetchFn = ctx.fetch ?? globalThis.fetch
  const timeoutMs = ctx.timeoutMs ?? 10_000

  if (Object.hasOwn(PRIVATE_REPOS, repo)) {
    const token = ctx.traypalToken ?? process.env.TRAYPAL_GITHUB_TOKEN
    if (!token) return { error: "TrayPal's repositories are private and not connected yet. Answer from the profile." }
    const full = PRIVATE_REPOS[repo]
    const res = await get(fetchFn, `${API}/repos/${full}/commits?per_page=${count}&author=${OWNER}`, token, timeoutMs)
    if (res.error) return { error: res.error }
    if (res.status === 409) return { found: true, repo: full, visibility: PRIVATE_VISIBILITY, commits: [] }
    if (!res.ok) return { error: "TrayPal's commit history is unavailable right now." } // never "not found": it exists
    return { found: true, repo: full, visibility: PRIVATE_VISIBILITY, commits: shape(await res.json()) }
  }

  const token = ctx.token ?? process.env.GITHUB_TOKEN
  const full = `${OWNER}/${repo}`

  const res = await get(fetchFn, `${API}/repos/${full}/commits?per_page=${count}`, token, timeoutMs)
  if (res.error) return { error: res.error }

  if (res.status === 404) {
    const result = { found: false, repo: full }
    const list = await get(fetchFn, `${API}/users/${OWNER}/repos?per_page=100&sort=pushed`, token, timeoutMs)
    if (!list.error && list.ok) result.public_repos = (await list.json()).map((r) => r.name)
    return result
  }
  if (res.status === 409) return { found: true, repo: full, commits: [] } // GitHub's answer for an empty repo
  if (res.status === 403 || res.status === 429) {
    return { error: 'GitHub rate limit reached; nothing more can be looked up right now. Answer from the profile and say the live data is unavailable.' }
  }
  if (!res.ok) return { error: `GitHub answered ${res.status}; the commits could not be loaded.` }

  return { found: true, repo: full, commits: shape(await res.json()) }
}

// Only these three fields ever leave: never code, diffs, or authors' emails.
function shape(data) {
  return data.map((c) => ({
    sha: c.sha.slice(0, 7),
    date: c.commit.author.date.slice(0, 10),
    message: c.commit.message.split('\n')[0].slice(0, 100),
  }))
}

async function get(fetchFn, url, token, timeoutMs) {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-chatbot' }
  if (token) headers.Authorization = `Bearer ${token}`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetchFn(url, { headers, signal: controller.signal })
  } catch (e) {
    if (e.name === 'AbortError') return { error: `GitHub timed out after ${timeoutMs / 1000} s; try again later.` }
    return { error: `could not reach GitHub: ${e.message}` }
  } finally {
    clearTimeout(timer)
  }
}
