// No network: the leak finder that scripts/live-check.mjs runs over the deployed page and its scripts.
import { describe, expect, it } from 'vitest'
import { findLeaks } from '../../scripts/live-check.mjs'

describe('findLeaks', () => {
  it('finds an OpenRouter key, a provider URL, and a model id', () => {
    // A fake key, split so the repository's own key scan (gate.yml) does not flag this file.
    const fakeKey = 'sk-or-' + 'v1-abcdef1234567890'
    const text = `a="${fakeKey}"; fetch("https://openrouter.ai/api/v1/chat/completions"); m="minimax/minimax-m3"`
    expect(findLeaks(text).map((l) => l.kind).sort()).toEqual(['key', 'model', 'provider'])
  })
  it('finds a bearer header and a GitHub token', () => {
    expect(findLeaks('headers:{Authorization:"Bearer abc"}').map((l) => l.kind)).toContain('authorization')
    expect(findLeaks('t="ghp_abcdefghijklmnopqrstuvwxyz0123456789"').map((l) => l.kind)).toContain('key')
  })
  it('a normal bundle is clean', () => {
    expect(findLeaks('fetch("/api/chat",{method:"POST"}); const x = "Authorization failed"')).toEqual([])
  })
})
