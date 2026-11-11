// The real tool: the latest commits in one of Ethan's public GitHub repositories.
// The owner is fixed here, so the model can only ever ask about Ethan's repositories.
// Everything that can go wrong comes back as a result the model can read, never an exception.

export const OWNER = 'weambrossi'
const API = 'https://api.github.com'

export async function recentCommits({ repo, count = 5 }, ctx = {}) {
  const fetchFn = ctx.fetch ?? globalThis.fetch
  const token = ctx.token ?? process.env.GITHUB_TOKEN
  const timeoutMs = ctx.timeoutMs ?? 10_000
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

  const data = await res.json()
  return {
    found: true,
    repo: full,
    commits: data.map((c) => ({
      sha: c.sha.slice(0, 7),
      date: c.commit.author.date.slice(0, 10),
      message: c.commit.message.split('\n')[0].slice(0, 100),
    })),
  }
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
