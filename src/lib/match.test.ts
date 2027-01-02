import { describe, expect, it } from 'vitest'
import { SCHOOLS } from '@/data/schools'
import {
  EMPTY_ANSWERS,
  PRIORITIES,
  hasAnswers,
  matchSchools,
  scoreSchool,
  type MatchAnswers,
} from '@/lib/match'

const one = (answers: Partial<MatchAnswers>) => {
  const full: MatchAnswers = { ...EMPTY_ANSWERS, ...answers }
  return { full, results: matchSchools(full) }
}

describe('scoreSchool', () => {
  it('scores 0 points when there is nothing to answer', () => {
    for (const school of SCHOOLS) {
      expect(scoreSchool(school, EMPTY_ANSWERS).score).toBe(0)
    }
  })

  it('gives a perfect score when every stated preference is met', () => {
    const school = SCHOOLS[0]!
    const answers: MatchAnswers = {
      entryClass: school.gradesFrom,
      boarding: school.boardingType,
      feeCeiling: school.annualFeeMax,
      board: school.boards[0]!,
      gender: school.gender,
      priorities: ['scholarships'],
    }
    const result = scoreSchool(school, answers)
    if (school.scholarships) {
      expect(result.score).toBe(100)
      expect(result.band).toBe('strong')
      expect(result.misses).toHaveLength(0)
    }
  })

  it('always explains itself: every factor names a real value from the dataset', () => {
    const { results } = one({ entryClass: 6, boarding: 'Full boarding', feeCeiling: 900_000 })
    for (const result of results) {
      expect(result.factors.length).toBe(3)
      for (const factor of result.factors) {
        expect(factor.label.length).toBeGreaterThan(0)
        expect(factor.detail.length).toBeGreaterThan(0)
      }
    }
  })

  it('counts a co-educational school as matching a single-sex preference', () => {
    const coed = SCHOOLS.find((school) => school.gender === 'Co-educational')!
    const result = scoreSchool(coed, { ...EMPTY_ANSWERS, gender: "Girls' school" })
    const factor = result.factors.find((item) => item.id === 'gender')
    expect(factor?.met).toBe(true)
  })

  it('never marks a school that does not reach the entry class', () => {
    const school = SCHOOLS.find((candidate) => candidate.gradesFrom === 6)!
    const result = scoreSchool(school, { ...EMPTY_ANSWERS, entryClass: 4 })
    expect(result.factors.find((factor) => factor.id === 'class')?.met).toBe(false)
  })

  it('treats the fee answer as a ceiling on the cheapest year, and says the band either way', () => {
    const expensive = SCHOOLS.reduce((a, b) => (a.annualFeeMin > b.annualFeeMin ? a : b))
    const result = scoreSchool(expensive, { ...EMPTY_ANSWERS, feeCeiling: 300_000 })
    const factor = result.factors.find((item) => item.id === 'fee')
    expect(factor?.met).toBe(false)
    expect(factor?.detail).toMatch(/lakh/)
  })

  it('ignores an unknown priority from a shared link instead of scoring it', () => {
    const school = SCHOOLS[0]!
    const answers = {
      ...EMPTY_ANSWERS,
      priorities: ['nonsense' as never],
    }
    expect(scoreSchool(school, answers).factors).toHaveLength(0)
  })

  it('ranks the misses by weight, so the biggest reason comes first', () => {
    const { results } = one({ entryClass: 6, feeCeiling: 300_000, boarding: 'Full boarding' })
    for (const result of results) {
      const weights = result.misses.map((miss) => miss.weight)
      expect(weights).toEqual([...weights].sort((a, b) => b - a))
    }
  })
})

describe('matchSchools', () => {
  it('scores every school in the dataset exactly once', () => {
    const { results } = one({ entryClass: 6 })
    expect(results).toHaveLength(SCHOOLS.length)
    expect(new Set(results.map((result) => result.school.slug)).size).toBe(SCHOOLS.length)
  })

  it('is deterministic and breaks ties by name', () => {
    const answers: MatchAnswers = { ...EMPTY_ANSWERS, boarding: 'Full boarding' }
    const first = matchSchools(answers)
    const second = matchSchools(answers)
    expect(first.map((result) => result.school.slug)).toEqual(
      second.map((result) => result.school.slug),
    )

    const tied = first.filter((result) => result.score === first[0]!.score)
    const names = tied.map((result) => result.school.name)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
  })

  it('sorts by score, highest first', () => {
    const { results } = one({ boarding: 'Weekly boarding', feeCeiling: 500_000 })
    const scores = results.map((result) => result.score)
    expect(scores).toEqual([...scores].sort((a, b) => b - a))
  })

  it('puts a school that meets everything above one that meets nothing', () => {
    const weekly = SCHOOLS.filter((school) => school.boardingType === 'Weekly boarding')
    const full = SCHOOLS.filter((school) => school.boardingType === 'Full boarding')
    expect(weekly.length).toBeGreaterThan(0)
    expect(full.length).toBeGreaterThan(0)

    const { results } = one({ boarding: 'Weekly boarding' })
    const worstWeekly = Math.min(
      ...results.filter((r) => weekly.includes(r.school)).map((r) => r.score),
    )
    const bestFull = Math.max(...results.filter((r) => full.includes(r.school)).map((r) => r.score))
    expect(worstWeekly).toBeGreaterThan(bestFull)
  })

  it('accepts a different school list, so the prompt can be tested without the dataset', () => {
    const sample = [
      { ...SCHOOLS[0]!, slug: 'b-school', name: 'B School' },
      { ...SCHOOLS[0]!, slug: 'a-school', name: 'A School' },
    ]
    expect(matchSchools({ ...EMPTY_ANSWERS }, sample).map((r) => r.school.name)).toEqual([
      'A School',
      'B School',
    ])
  })
})

describe('hasAnswers', () => {
  it('is false until something is chosen', () => {
    expect(hasAnswers(EMPTY_ANSWERS)).toBe(false)
    expect(hasAnswers({ ...EMPTY_ANSWERS, entryClass: 6 })).toBe(true)
    expect(hasAnswers({ ...EMPTY_ANSWERS, priorities: [PRIORITIES[0]!] })).toBe(true)
  })
})
