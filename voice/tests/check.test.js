// No-key tests for the transcript checker (spec §12, behaviors 1, 3, 4).
import { describe, expect, it } from 'vitest'
import { compare, wer, words } from '../check.js'

const SAID = 'My name is Ethan Ambrossi and I am taking CPSC 415 at Trinity College.' // 14 words
const SAID13 = 'Ethan Ambrossi built TrayPal and Wright and is taking CPSC 415 at Trinity.' // 13 words

describe('words', () => {
  it('ignores case and punctuation', () => {
    expect(words("Hello, World!  It's 415.")).toEqual(['hello', 'world', "it's", '415'])
  })
  it('treats a curly apostrophe like a straight one', () => {
    expect(words('Ethan’s site')).toEqual(["ethan's", 'site'])
  })
})

describe('wer', () => {
  it('a perfect transcript scores zero', () => {
    expect(wer(SAID, SAID)).toBe(0)
    expect(wer(SAID, 'my name is ethan ambrossi, and i am taking cpsc 415 at trinity college')).toBe(0)
  })

  it('one substituted word in thirteen scores one thirteenth', () => {
    expect(words(SAID13)).toHaveLength(13)
    expect(wer(SAID13, SAID13.replace('Ambrossi', 'Ambrosia'))).toBeCloseTo(1 / 13, 9)
  })

  it('the empty reply scores one', () => {
    expect(wer(SAID, '')).toBe(1)
    expect(wer(SAID, null)).toBe(1)
    expect(wer(SAID, undefined)).toBe(1)
  })
})

describe('compare', () => {
  it('the empty reply is reported, not raised', () => {
    const r = compare(SAID, null, ['Ambrossi'])
    expect(r).toMatchObject({ ok: false, empty: true, wer: 1 })
  })

  it('a name that must survive is reported even when the rate is within tolerance', () => {
    const r = compare(SAID13, SAID13.replace('Ambrossi', 'Ambrosi'), ['Ambrossi', '415'])
    expect(r.wer).toBeLessThanOrEqual(0.15)
    expect(r.missing).toEqual(['Ambrossi'])
    expect(r.ok).toBe(false)
  })

  it('a number read as words is a miss', () => {
    expect(compare(SAID, SAID.replace('415', 'four fifteen'), ['415']).missing).toEqual(['415'])
  })

  it('spacing and case do not count', () => {
    const got = 'compared with a boot camp grad from cpsc415 and trayPal'
    expect(compare('x', got, ['bootcamp', 'CPSC 415', 'TrayPal'], 99).missing).toEqual([])
  })

  it('small drift within the tolerance is ok', () => {
    const r = compare(SAID13, SAID13.replace(' at Trinity.', '.'), ['Ambrossi']) // 2 words dropped of 13
    expect(r.wer).toBe(Number((2 / 13).toFixed(3)))
    expect(r.ok).toBe(false) // 0.154 > 0.15
    expect(compare(SAID13, SAID13.replace(' Trinity.', '.'), ['Ambrossi']).ok).toBe(true) // 1/13
  })

  it('defaults the tolerance to 0.15 and lets a clip raise it', () => {
    const got = SAID13.replace(' at Trinity.', '.')
    expect(compare(SAID13, got).ok).toBe(false)
    expect(compare(SAID13, got, [], 0.2).ok).toBe(true)
  })
})
