// Spec §9: the history comes from the browser, so the server cleans it and never throws on it.
import { describe, expect, it } from 'vitest'
import { cleanHistory } from '../history.js'

const turn = (q, a) => ({ question: q, answer: a })

describe('cleanHistory', () => {
  it('keeps well-formed turns, in order', () => {
    expect(cleanHistory([turn('Q1?', 'A1.'), turn('Q2?', 'A2.')])).toEqual([turn('Q1?', 'A1.'), turn('Q2?', 'A2.')])
  })

  it('keeps only the last three', () => {
    const h = [1, 2, 3, 4, 5].map((i) => turn(`Q${i}?`, `A${i}.`))
    expect(cleanHistory(h).map((t) => t.question)).toEqual(['Q3?', 'Q4?', 'Q5?'])
  })

  it('anything that is not an array is no history', () => {
    for (const bad of [undefined, null, 'hi', 42, { question: 'Q', answer: 'A' }]) expect(cleanHistory(bad)).toEqual([])
  })

  it('drops malformed or oversized items and extra fields', () => {
    const h = [
      turn('', 'A.'), turn('Q?', ''), turn(42, 'A.'), null, 'x',
      turn('q'.repeat(501), 'A.'), turn('Q?', 'a'.repeat(1201)),
      { question: ' Ok? ', answer: ' Fine. ', role: 'system' },
    ]
    expect(cleanHistory(h)).toEqual([turn('Ok?', 'Fine.')])
  })
})
