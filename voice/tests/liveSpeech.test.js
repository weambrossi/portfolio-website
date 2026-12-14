// Live words in the input while recording (spec §23). No browser, no model.
import { describe, expect, it, vi } from 'vitest'
import { recognizerFor, startLiveSpeech, textOf } from '../../src/liveSpeech.js'

const result = (transcript) => [{ transcript }]

class FakeRecognizer {
  static last
  constructor() { FakeRecognizer.last = this }
  start = vi.fn()
  abort = vi.fn()
}

describe('recognizerFor', () => {
  it('finds the standard or the prefixed recognizer', () => {
    expect(recognizerFor({ SpeechRecognition: FakeRecognizer })).toBe(FakeRecognizer)
    expect(recognizerFor({ webkitSpeechRecognition: FakeRecognizer })).toBe(FakeRecognizer)
  })
  it('is null without support, on a touch device, and on the server', () => {
    expect(recognizerFor({})).toBeNull()
    expect(recognizerFor({ SpeechRecognition: FakeRecognizer, matchMedia: () => ({ matches: true }) })).toBeNull()
    expect(recognizerFor(undefined)).toBeNull()
  })
})

describe('startLiveSpeech', () => {
  it('joins final and interim results into one line', () => {
    expect(textOf([result('what did Ethan'), result(' build  at JPMorgan')])).toBe('what did Ethan build at JPMorgan')
  })
  it('reports the words heard so far', () => {
    const onText = vi.fn()
    startLiveSpeech(FakeRecognizer, onText)
    expect(FakeRecognizer.last).toMatchObject({ continuous: true, interimResults: true })
    FakeRecognizer.last.onresult({ results: [result('where does')] })
    FakeRecognizer.last.onresult({ results: [result('where does he work')] })
    expect(onText.mock.calls).toEqual([['where does'], ['where does he work']])
  })
  it('ignores a result that arrives after it was ended', () => {
    const onText = vi.fn()
    const end = startLiveSpeech(FakeRecognizer, onText)
    end()
    FakeRecognizer.last.onresult({ results: [result('late')] })
    expect(FakeRecognizer.last.abort).toHaveBeenCalled()
    expect(onText).not.toHaveBeenCalled()
  })
  it('never throws, so the recording carries on', () => {
    const Broken = class { start() { throw new Error('not allowed') } abort() { throw new Error('ended') } }
    expect(() => startLiveSpeech(Broken, () => {})()).not.toThrow()
    expect(() => startLiveSpeech(null, () => {})()).not.toThrow()
  })
})
