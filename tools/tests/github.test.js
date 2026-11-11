// Step 2: the real tool, with GitHub stubbed. Every failure is a result, never an exception.
import { describe, expect, it } from 'vitest'
import { recentCommits } from '../github.js'
import { stubFetch } from './fakes.js'

const commit = (sha, date, message) => ({ sha, commit: { author: { date }, message } })

describe('recentCommits', () => {
  it('returns short SHAs, dates, and first lines, with the owner fixed in code', async () => {
    const fetch = stubFetch({
      '/repos/weambrossi/traypal/commits': { body: [
        commit('a1b2c3d4e5f6a7b8', '2026-11-10T14:00:00Z', 'Add dark mode\n\nLong body here'),
        commit('0f9e8d7c6b5a4321', '2026-11-08T09:30:00Z', 'Fix menu cache'),
      ] },
    })
    const r = await recentCommits({ repo: 'traypal', count: 2 }, { fetch })
    expect(r).toEqual({ found: true, repo: 'weambrossi/traypal', commits: [
      { sha: 'a1b2c3d', date: '2026-11-10', message: 'Add dark mode' },
      { sha: '0f9e8d7', date: '2026-11-08', message: 'Fix menu cache' },
    ] })
    expect(fetch.calls[0].url).toBe('https://api.github.com/repos/weambrossi/traypal/commits?per_page=2')
    expect(fetch.calls[0].init.headers['User-Agent']).toBeTruthy()
    expect(fetch.calls[0].init.headers.Authorization).toBeUndefined()
  })

  it('defaults to five commits and sends the token when there is one', async () => {
    const fetch = stubFetch({ '/commits': { body: [] } })
    await recentCommits({ repo: 'wright' }, { fetch, token: 't0ken' })
    expect(fetch.calls[0].url).toMatch(/per_page=5$/)
    expect(fetch.calls[0].init.headers.Authorization).toBe('Bearer t0ken')
  })

  it('a repository that does not exist lists the public ones instead', async () => {
    const fetch = stubFetch({
      '/repos/weambrossi/blockchain-voting/commits': { status: 404, body: { message: 'Not Found' } },
      '/users/weambrossi/repos': { body: [{ name: 'wright' }, { name: 'curiodex-web' }] },
    })
    const r = await recentCommits({ repo: 'blockchain-voting' }, { fetch })
    expect(r).toEqual({ found: false, repo: 'weambrossi/blockchain-voting', public_repos: ['wright', 'curiodex-web'] })
  })

  it('a 404 still answers when the repo listing fails too', async () => {
    const fetch = stubFetch({
      '/commits': { status: 404 },
      '/users/weambrossi/repos': { status: 500 },
    })
    expect(await recentCommits({ repo: 'nope' }, { fetch })).toEqual({ found: false, repo: 'weambrossi/nope' })
  })

  it('an empty repository (409) has no commits, not an error', async () => {
    const fetch = stubFetch({ '/commits': { status: 409 } })
    expect(await recentCommits({ repo: 'empty' }, { fetch })).toEqual({ found: true, repo: 'weambrossi/empty', commits: [] })
  })

  it('the rate limit is an error result that says what to do', async () => {
    for (const status of [403, 429]) {
      const fetch = stubFetch({ '/commits': { status, headers: { 'x-ratelimit-remaining': '0' } } })
      expect((await recentCommits({ repo: 'wright' }, { fetch })).error).toMatch(/rate limit/)
    }
  })

  it('other HTTP errors, network failures, and timeouts are error results', async () => {
    expect((await recentCommits({ repo: 'wright' }, { fetch: stubFetch({ '/commits': { status: 502 } }) })).error)
      .toMatch(/GitHub answered 502/)
    const down = async () => { throw new TypeError('fetch failed') }
    expect((await recentCommits({ repo: 'wright' }, { fetch: down })).error).toMatch(/could not reach GitHub/)
    const hang = (url, { signal }) => new Promise((_, reject) =>
      signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))))
    expect((await recentCommits({ repo: 'wright' }, { fetch: hang, timeoutMs: 20 })).error).toMatch(/timed out/)
  })
})
