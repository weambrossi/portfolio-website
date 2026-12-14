// Step 3: the loop, against a scripted model. Each test says exactly what the "model" did and
// checks what the program did about it.
import { describe, expect, it, vi } from 'vitest'
import { CAP_ANSWER, runLoop } from '../loop.js'
import { RECENT_COMMITS_SCHEMA } from '../schema.js'
import { EMPTY_ANSWER } from '../sources.js'
import { FakeClient, answer, cutOff, toolCall, toolCalls } from './fakes.js'

const COMMITS = { found: true, repo: 'weambrossi/traypal', commits: [{ sha: 'a1b2c3d', date: '2026-11-10', message: 'Add dark mode' }] }

function registry(run = vi.fn(async () => COMMITS), extra = {}) {
  return { recent_commits: { schema: RECENT_COMMITS_SCHEMA, run, sideEffect: false }, ...extra }
}

const go = (client, reg, opts = {}) =>
  runLoop({ question: 'What has Ethan worked on lately?', system: 'SYSTEM', client, model: 'test/model', registry: reg, ...opts })

describe('runLoop', () => {
  it('single shot: the result goes back as a tool message with the right tool_call_id', async () => {
    const fake = new FakeClient([toolCall('recent_commits', '{"repo": "traypal"}'), answer('His latest TrayPal commit was a1b2c3d, "Add dark mode".')])
    const r = await go(fake, registry())
    expect(r.stoppedBy).toBe('answer')
    expect(r.answer).toMatch(/a1b2c3d/)
    expect(fake.sent).toHaveLength(2)
    expect(fake.sent[0].tools.map((t) => t.function.name)).toEqual(['recent_commits']) // schema sent with the request
    expect(fake.sent[0].messages[0]).toEqual({ role: 'system', content: 'SYSTEM' })
    const second = fake.sent[1].messages
    expect(second.at(-2)).toMatchObject({ role: 'assistant', tool_calls: [{ id: 'call_1', function: { name: 'recent_commits', arguments: '{"repo": "traypal"}' } }] })
    expect(second.at(-1).role).toBe('tool')
    expect(second.at(-1).tool_call_id).toBe('call_1')
    expect(JSON.parse(second.at(-1).content)).toEqual(COMMITS)
    expect(r.trace[0]).toMatchObject({ step: 1, tool: 'recent_commits', arguments: '{"repo": "traypal"}', result: COMMITS })
    expect(r.steps).toBe(2)
    expect(r.cost).toBeCloseTo(0.0002, 9)
  })

  it('no tool needed: one call, and the trace says the model answered directly', async () => {
    const fake = new FakeClient([answer('Ethan worked at JPMorgan Chase in Summer 2026.')])
    const r = await go(fake, registry())
    expect(fake.sent).toHaveLength(1)
    expect(r.trace).toEqual([expect.objectContaining({ step: 1, answered: true })])
    expect(r.trace.some((t) => t.tool)).toBe(false)
  })

  it('bad arguments: the error goes back to the model, the loop continues, the correction runs', async () => {
    const run = vi.fn(async () => COMMITS)
    const fake = new FakeClient([
      toolCall('recent_commits', '{"repository": "traypal"}'),
      toolCall('recent_commits', '{"repo": "traypal"}', 'call_2'),
      answer('TrayPal\'s latest commit is "Add dark mode".'),
    ])
    const r = await go(fake, registry(run))
    const firstResult = JSON.parse(fake.sent[1].messages.at(-1).content)
    expect(firstResult.error).toMatch(/missing required argument 'repo'/)
    expect(run).toHaveBeenCalledTimes(1)
    expect(run).toHaveBeenCalledWith({ repo: 'traypal' }, expect.anything())
    expect(r.stoppedBy).toBe('answer')
  })

  it('unknown tool: an error result, and nothing runs', async () => {
    const run = vi.fn()
    const fake = new FakeClient([toolCall('get_resume', '{}'), answer("I can't get a resume, but I can tell you about his projects.")])
    const r = await go(fake, registry(run))
    expect(JSON.parse(fake.sent[1].messages.at(-1).content).error).toMatch(/unknown tool 'get_resume'/)
    expect(run).not.toHaveBeenCalled()
    expect(r.trace[0].result.error).toMatch(/unknown tool/)
  })

  it('endless caller: stopped by the cap, and the answer is the program\'s sentence', async () => {
    const fake = new FakeClient(Array.from({ length: 10 }, (_, i) =>
      toolCall('recent_commits', '{"repo": "traypal"}', `c${i}`, 'Let me check one more time…')))
    const r = await go(fake, registry(), { maxSteps: 4 })
    expect(fake.sent).toHaveLength(4)
    expect(r.stoppedBy).toBe('cap')
    expect(r.answer).toBe(CAP_ANSWER)
    expect(r.answer).not.toMatch(/check one more time/)
    expect(r.trace.filter((t) => t.tool)).toHaveLength(4)
  })

  it('the default cap is four steps', async () => {
    const fake = new FakeClient(Array.from({ length: 10 }, (_, i) => toolCall('recent_commits', '{"repo": "x"}', `c${i}`)))
    expect((await go(fake, registry())).steps).toBe(4)
  })

  it('side effect held: recorded as pending, never run, and the model is told nothing was done', async () => {
    const send = vi.fn()
    const sendNote = {
      schema: { type: 'function', function: { name: 'send_note', description: 'test only',
        parameters: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false } } },
      run: send,
      sideEffect: true,
    }
    const fake = new FakeClient([toolCall('send_note', '{"text": "Recruiter wants coffee"}'), answer('I can pass that along once you confirm.')])
    const r = await go(fake, registry(vi.fn(), { send_note: sendNote }))
    expect(send).not.toHaveBeenCalled()
    expect(r.pending).toEqual([{ tool: 'send_note', arguments: { text: 'Recruiter wants coffee' } }])
    expect(JSON.parse(fake.sent[1].messages.at(-1).content).error).toMatch(/nothing was done/)
  })

  it('parallel calls: every call gets exactly one result, in order', async () => {
    const fake = new FakeClient([
      toolCalls([['recent_commits', '{"repo": "traypal"}', 'a'], ['recent_commits', '{"repo": "wright"}', 'b']]),
      answer('Both are active.'),
    ])
    const r = await go(fake, registry())
    const toolMsgs = fake.sent[1].messages.filter((m) => m.role === 'tool')
    expect(toolMsgs.map((m) => m.tool_call_id)).toEqual(['a', 'b'])
    expect(r.trace.filter((t) => t.tool)).toHaveLength(2)
  })

  it('an empty answer is replaced by the program\'s sentence', async () => {
    const r = await go(new FakeClient([answer('   ')]), registry())
    expect(r.answer).toBe(EMPTY_ANSWER)
  })
})

describe('runLoop with a broken reply (spec §15)', () => {
  const CUT = '{"answer": "Ethan has worked at JPMorgan Chase and at Strategic Value'
  const GOOD = '{"answer": "He interned at JPMorgan Chase.", "sources": ["exp-jpmorgan-chase-2026"]}'

  it('asks again once with the same request, and adds the cost of both calls', async () => {
    const fake = new FakeClient([cutOff(CUT), answer(GOOD)])
    const r = await go(fake, registry())
    expect(r).toMatchObject({ answer: GOOD, stoppedBy: 'answer', steps: 2 })
    expect(fake.sent[1]).toEqual(fake.sent[0])
    expect(r.cost).toBeCloseTo(0.0002, 9)
    expect(r.trace).toMatchObject([{ answered: false, broken: true, finish: 'length' }, { answered: true, finish: 'stop' }])
    expect(JSON.stringify(r.trace)).not.toMatch(/Strategic Value/)
  })
  it('judges the text, not only finish_reason: a provider that says "stop" is caught too', async () => {
    expect((await go(new FakeClient([cutOff(CUT, 'stop'), answer(GOOD)]), registry())).answer).toBe(GOOD)
  })
  it('a second broken reply ends in the fixed sentence, with no third call', async () => {
    const fake = new FakeClient([cutOff(CUT), cutOff(CUT), answer(GOOD)])
    expect(await go(fake, registry())).toMatchObject({ answer: EMPTY_ANSWER, stoppedBy: 'broken', steps: 2 })
    expect(fake.sent).toHaveLength(2)
  })
  it('never goes past the step cap', async () => {
    const fake = new FakeClient([...[1, 2, 3].map((i) => toolCall('recent_commits', '{"repo": "traypal"}', `c${i}`)), cutOff(CUT), answer(GOOD)])
    expect(await go(fake, registry())).toMatchObject({ answer: EMPTY_ANSWER, stoppedBy: 'broken', steps: 4 })
    expect(fake.sent).toHaveLength(4)
  })
  it('does not ask again when the loop has already run too long', async () => {
    const fake = new FakeClient([cutOff(CUT), answer(GOOD)])
    expect(await go(fake, registry(), { retryWithinMs: -1 })).toMatchObject({ answer: EMPTY_ANSWER, stoppedBy: 'broken', steps: 1 })
  })
  it('an empty reply whose budget ran out is asked again', async () => {
    expect((await go(new FakeClient([cutOff(''), answer(GOOD)]), registry())).answer).toBe(GOOD)
  })
  it('plain text and complete JSON are accepted as before, even at the token limit', async () => {
    for (const t of ['Ethan worked at JPMorgan Chase.', GOOD]) {
      expect(await go(new FakeClient([cutOff(t)]), registry())).toMatchObject({ answer: t, stoppedBy: 'answer', steps: 1 })
    }
  })
})

describe('runLoop with follow-up history (spec §9)', () => {
  it('puts earlier turns between the system prompt and the new question, oldest first', async () => {
    const fake = new FakeClient([answer('Before that, Strategic Value Partners in 2025.')])
    await go(fake, registry(), { question: 'What about before that?', history: [
      { question: 'Most recent job?', answer: 'JPMorgan Chase, Summer 2026.' },
      { question: 'Where?', answer: 'Payments.' },
    ] })
    expect(fake.sent[0].messages.map((m) => [m.role, m.content])).toEqual([
      ['system', 'SYSTEM'],
      ['user', 'Most recent job?'], ['assistant', 'JPMorgan Chase, Summer 2026.'],
      ['user', 'Where?'], ['assistant', 'Payments.'],
      ['user', 'What about before that?'],
    ])
  })
})
