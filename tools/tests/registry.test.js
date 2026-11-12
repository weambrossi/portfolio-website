// Step 1: the decision. Every request is parsed and validated in code; every problem comes back
// as a result the model can read, never an exception; side effects are held for a person.
import { describe, expect, it, vi } from 'vitest'
import { RECENT_COMMITS_SCHEMA } from '../schema.js'
import { REGISTRY, runTool, toolSchemas } from '../registry.js'

function registryWith(run, extra = {}) {
  return { recent_commits: { schema: RECENT_COMMITS_SCHEMA, run, sideEffect: false }, ...extra }
}

describe('the schema the model sees', () => {
  it('is one OpenAI-style function tool with JSON Schema arguments', () => {
    const [tool] = toolSchemas(REGISTRY)
    expect(toolSchemas(REGISTRY)).toHaveLength(1)
    expect(tool.type).toBe('function')
    expect(tool.function.name).toBe('recent_commits')
    expect(tool.function.description).toMatch(/call this before/i)
    expect(tool.function.parameters.required).toEqual(['repo'])
    expect(tool.function.parameters.additionalProperties).toBe(false)
  })
})

describe('runTool', () => {
  it('single shot: parses the argument string and runs the tool with it', async () => {
    const run = vi.fn(async () => ({ found: true, commits: [] }))
    const r = await runTool('recent_commits', '{"repo": "traypal", "count": 3}', registryWith(run))
    expect(run).toHaveBeenCalledWith({ repo: 'traypal', count: 3 }, expect.anything())
    expect(r).toEqual({ found: true, commits: [] })
  })

  it('bad arguments: text that is not JSON is an error result', async () => {
    const run = vi.fn()
    const r = await runTool('recent_commits', '{"repo": "tray', registryWith(run))
    expect(r.error).toMatch(/not valid JSON/)
    expect(run).not.toHaveBeenCalled()
  })

  it('bad arguments: a missing required argument says what to send instead', async () => {
    const run = vi.fn()
    const r = await runTool('recent_commits', '{"repository": "traypal"}', registryWith(run))
    expect(r.error).toMatch(/missing required argument 'repo'/)
    expect(r.error).toMatch(/Call recent_commits with/)
    expect(run).not.toHaveBeenCalled()
  })

  it('bad arguments: wrong type, unexpected key, pattern, and range are all refused', async () => {
    const run = vi.fn()
    const reg = registryWith(run)
    expect((await runTool('recent_commits', '{"repo": 42}', reg)).error).toMatch(/'repo' must be a string/)
    expect((await runTool('recent_commits', '{"repo": "traypal", "owner": "x"}', reg)).error).toMatch(/unexpected argument 'owner'/)
    expect((await runTool('recent_commits', '{"repo": "someone/traypal"}', reg)).error).toMatch(/without the owner/)
    expect((await runTool('recent_commits', '{"repo": "traypal", "count": 50}', reg)).error).toMatch(/between 1 and 10/)
    expect((await runTool('recent_commits', '{"repo": "traypal", "count": "5"}', reg)).error).toMatch(/'count' must be an integer/)
    expect((await runTool('recent_commits', '["traypal"]', reg)).error).toMatch(/JSON object/)
    expect(run).not.toHaveBeenCalled()
  })

  it('an empty argument string is treated as {} (and then fails validation)', async () => {
    const r = await runTool('recent_commits', '', registryWith(vi.fn()))
    expect(r.error).toMatch(/missing required argument 'repo'/)
  })

  it('unknown tool: nothing runs and the error names the only tool', async () => {
    const run = vi.fn()
    const r = await runTool('delete_profile', '{}', registryWith(run))
    expect(r.error).toBe("unknown tool 'delete_profile'; the only tool is recent_commits")
    expect(run).not.toHaveBeenCalled()
  })

  it('side effect held: a sideEffect tool is recorded as pending and never run', async () => {
    const send = vi.fn()
    const sendNote = {
      schema: { type: 'function', function: { name: 'send_note', description: 'test only',
        parameters: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false } } },
      run: send,
      sideEffect: true,
    }
    const r = await runTool('send_note', '{"text": "hi"}', registryWith(vi.fn(), { send_note: sendNote }))
    expect(r.error).toBe("send_note needs the visitor's confirmation; nothing was done")
    expect(r.pending).toEqual({ tool: 'send_note', arguments: { text: 'hi' } })
    expect(send).not.toHaveBeenCalled()
  })

  it('a tool that throws still comes back as an error result', async () => {
    const r = await runTool('recent_commits', '{"repo": "traypal"}', registryWith(async () => { throw new Error('boom') }))
    expect(r.error).toMatch(/recent_commits failed: boom/)
  })
})

describe('the schema names the TrayPal repositories', () => {
  it('tells the model traypal and traypal_mobile exist and only Ethan\'s commits are shown', () => {
    const d = toolSchemas(REGISTRY)[0].function.description
    expect(d).toMatch(/traypal_mobile/)
    expect(d).toMatch(/only Ethan's commits/i)
  })
})
