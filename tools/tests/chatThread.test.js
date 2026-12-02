// The hero chat's state (spec §8), tested without a browser.
import { describe, expect, it } from 'vitest'
import { chatThread, initialThread } from '../../src/chatThread.js'

const ask = (state, question) => chatThread(state, { type: 'ask', question })

describe('chatThread', () => {
  it('starts closed with no turns', () => {
    expect(initialThread).toEqual({ open: false, turns: [] })
  })

  it('the first question opens the chat view and is pending', () => {
    const s = ask(initialThread, '  What has Ethan built lately?  ')
    expect(s.open).toBe(true)
    expect(s.turns).toEqual([{ id: 1, question: 'What has Ethan built lately?', status: 'pending', answer: '' }])
  })

  it('an empty question changes nothing', () => {
    expect(ask(initialThread, '   ')).toBe(initialThread)
  })

  it('a new question is ignored while one is still pending', () => {
    const s = ask(initialThread, 'First?')
    expect(ask(s, 'Second?')).toBe(s)
  })

  it('an answer attaches to the question it belongs to', () => {
    let s = ask(initialThread, 'First?')
    s = chatThread(s, { type: 'answered', id: 1, answer: 'Wright.' })
    expect(s.turns[0]).toMatchObject({ status: 'done', answer: 'Wright.' })
  })

  it('a follow-up appends below, and the first question stays first', () => {
    let s = ask(initialThread, 'First?')
    s = chatThread(s, { type: 'answered', id: 1, answer: 'A.' })
    s = ask(s, 'Second?')
    expect(s.turns.map((t) => [t.id, t.question, t.status])).toEqual([[1, 'First?', 'done'], [2, 'Second?', 'pending']])
  })

  it('a failure keeps the thread and the view open, so the visitor can ask again', () => {
    let s = ask(initialThread, 'First?')
    s = chatThread(s, { type: 'failed', id: 1, message: "I couldn't reach the chatbot." })
    expect(s.open).toBe(true)
    expect(s.turns[0]).toMatchObject({ status: 'error', answer: "I couldn't reach the chatbot." })
    expect(ask(s, 'Again?').turns).toHaveLength(2)
  })

  it('a late answer for an unknown id changes nothing', () => {
    const s = ask(initialThread, 'First?')
    expect(chatThread(s, { type: 'answered', id: 99, answer: 'x' })).toEqual(s)
  })
})

describe('historyFor (spec §9)', () => {
  it('the last three answered turns, without errors or the pending question', async () => {
    const { historyFor } = await import('../../src/chatThread.js')
    let s = initialThread
    for (let i = 1; i <= 5; i++) {
      s = ask(s, `Q${i}?`)
      s = chatThread(s, i === 4 ? { type: 'failed', id: i, message: 'oops' } : { type: 'answered', id: i, answer: `A${i}.` })
    }
    s = ask(s, 'Q6?') // pending: this is the question being sent
    expect(historyFor(s)).toEqual([
      { question: 'Q2?', answer: 'A2.' }, { question: 'Q3?', answer: 'A3.' }, { question: 'Q5?', answer: 'A5.' },
    ])
  })
})

describe('voice turns (Week 7, spec §13)', () => {
  it('a spoken question shows a placeholder until the transcript arrives, then shows what was heard', () => {
    let s = ask(initialThread, '…')
    s = chatThread(s, { type: 'heard', id: 1, question: 'Where did Ethan intern?' })
    expect(s.turns[0]).toMatchObject({ question: 'Where did Ethan intern?', status: 'pending' })
    s = chatThread(s, { type: 'answered', id: 1, answer: 'JPMorgan Chase.' })
    expect(s.turns[0]).toMatchObject({ question: 'Where did Ethan intern?', status: 'done' })
  })

  it('an empty transcript is shown as nothing heard, not as a blank question', () => {
    const s = chatThread(ask(initialThread, '…'), { type: 'heard', id: 1, question: '  ' })
    expect(s.turns[0].question).toBe('(nothing heard)')
  })

  it('an answer keeps the sources it came with, and none when there are none', () => {
    let s = ask(initialThread, 'First?')
    s = chatThread(s, { type: 'answered', id: 1, answer: 'Wright.', sources: [{ id: 'project-wright', label: 'Wright', href: '#/projects/wright' }] })
    expect(s.turns[0].sources).toEqual([{ id: 'project-wright', label: 'Wright', href: '#/projects/wright' }])
    let t = ask(initialThread, 'Second?')
    t = chatThread(t, { type: 'answered', id: 1, answer: 'Nope.' })
    expect(t.turns[0].sources).toEqual([])
  })
})
