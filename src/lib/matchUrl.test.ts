import { describe, expect, it } from 'vitest'
import { CLASS_SIZE_CEILINGS, EMPTY_ANSWERS, MATCH_STATES, type MatchAnswers } from '@/lib/match'
import { answersFromParams, answersToParams, buildQuizShareUrl } from '@/lib/matchUrl'

const full: MatchAnswers = {
  entryClass: 7,
  boarding: 'Weekly boarding',
  feeCeiling: 500_000,
  board: 'Cambridge International',
  gender: "Girls' school",
  state: 'Tamil Nadu',
  maxClassSize: 20,
  priorities: ['scholarships', 'small-classes'],
}

describe('quiz answers in the URL', () => {
  it('round-trips every answer', () => {
    const params = answersToParams(full)
    expect(answersFromParams(params)).toEqual(full)
  })

  it('round-trips an empty set', () => {
    expect(answersFromParams(answersToParams(EMPTY_ANSWERS))).toEqual(EMPTY_ANSWERS)
  })

  it('ignores junk instead of trusting the URL', () => {
    const parsed = answersFromParams(
      new URLSearchParams('class=99&boarding=spaceship&fee=free&board=Waldorf&gender=maybe&priorities=nonsense,scholarships'),
    )
    expect(parsed.entryClass).toBeNull()
    expect(parsed.boarding).toBe('either')
    expect(parsed.feeCeiling).toBeNull()
    expect(parsed.board).toBe('any')
    expect(parsed.gender).toBe('either')
    expect(parsed.priorities).toEqual(['scholarships'])
  })

  it('keeps a class inside 1–12 and rejects the rest', () => {
    expect(answersFromParams(new URLSearchParams('class=1')).entryClass).toBe(1)
    expect(answersFromParams(new URLSearchParams('class=12')).entryClass).toBe(12)
    expect(answersFromParams(new URLSearchParams('class=0')).entryClass).toBeNull()
    expect(answersFromParams(new URLSearchParams('class=6.5')).entryClass).toBeNull()
  })

  it('removes duplicate priorities', () => {
    const parsed = answersFromParams(
      new URLSearchParams('priorities=scholarships,scholarships,airport'),
    )
    expect(parsed.priorities).toEqual(['scholarships', 'airport'])
  })

  it('produces a stable query string for the same answers', () => {
    expect(answersToParams(full).toString()).toBe(answersToParams(full).toString())
  })
})

describe('quiz share links', () => {
  it('carries the answers and nothing else', () => {
    const url = buildQuizShareUrl(full, 'https://example.test')
    const query = url.split('?')[1] ?? ''
    expect(query).not.toMatch(/@|name|email/i)
    expect(answersFromParams(new URLSearchParams(query))).toEqual(full)
  })

  it('produces a bare URL when nothing has been answered', () => {
    const url = buildQuizShareUrl(EMPTY_ANSWERS, 'https://example.test')
    expect(url.includes('?')).toBe(false)
  })
})

describe('the state and class-size answers in a link', () => {
  it('keeps a state the dataset contains', () => {
    const state = MATCH_STATES[0]!
    const parsed = answersFromParams(answersToParams({ ...EMPTY_ANSWERS, state }))
    expect(parsed.state).toBe(state)
  })

  it('drops a state nobody has, rather than scoring every school against it', () => {
    expect(answersFromParams(new URLSearchParams('state=Atlantis')).state).toBeNull()
    expect(answersFromParams(new URLSearchParams('state=')).state).toBeNull()
  })

  it('keeps only the class-size ceilings the quiz offers', () => {
    const ceiling = CLASS_SIZE_CEILINGS[1]!
    expect(answersFromParams(new URLSearchParams(`classSize=${ceiling}`)).maxClassSize).toBe(ceiling)
    // 22 is a plausible number and still not one of our ceilings.
    expect(answersFromParams(new URLSearchParams('classSize=22')).maxClassSize).toBeNull()
    expect(answersFromParams(new URLSearchParams('classSize=ten')).maxClassSize).toBeNull()
    expect(answersFromParams(new URLSearchParams('classSize=-5')).maxClassSize).toBeNull()
  })
})
