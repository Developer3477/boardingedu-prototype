import { describe, expect, it } from 'vitest'
import { SCHOOLS } from '@/data/schools'
import {
  EMPTY_FILTERS,
  activeFilterGroups,
  countActiveFilters,
  coversGrade,
  filterSchools,
  filtersToParams,
  joinLabels,
  matchesFeeBand,
  matchesQuery,
  parseFilters,
  parseSort,
  sortSchools,
  suggestRelaxation,
  toggleValue,
} from '@/lib/filters'

const sample = SCHOOLS[0]!
const girlsSchool = SCHOOLS.find((school) => school.gender === "Girls' school")!

describe('demo dataset', () => {
  it('has between 8 and 12 schools, all labelled as demo data', () => {
    expect(SCHOOLS.length).toBeGreaterThanOrEqual(8)
    expect(SCHOOLS.length).toBeLessThanOrEqual(12)
    expect(SCHOOLS.every((school) => school.isDemo)).toBe(true)
  })

  it('has unique slugs and plausible fee bands', () => {
    const slugs = new Set(SCHOOLS.map((school) => school.slug))
    expect(slugs.size).toBe(SCHOOLS.length)
    for (const school of SCHOOLS) {
      expect(school.annualFeeMax).toBeGreaterThanOrEqual(school.annualFeeMin)
      expect(school.gradesTo).toBeGreaterThanOrEqual(school.gradesFrom)
    }
  })
})

describe('matchesQuery', () => {
  it('matches every word against name, city, state, board and type', () => {
    expect(matchesQuery(sample, 'kaveri')).toBe(true)
    expect(matchesQuery(sample, 'coimbatore')).toBe(true)
    expect(matchesQuery(sample, 'IB tam')).toBe(true)
    expect(matchesQuery(sample, 'boarding coimbatore')).toBe(true)
  })

  it('returns everything for an empty query', () => {
    expect(matchesQuery(sample, '   ')).toBe(true)
  })

  it('rejects non-matches', () => {
    expect(matchesQuery(sample, 'shillong')).toBe(false)
    expect(matchesQuery(sample, 'kaveri shillong')).toBe(false)
  })
})

describe('fee bands', () => {
  it('matches when the fee ranges overlap', () => {
    // 8.4L–11.2L overlaps "8 lakh and above" only.
    expect(matchesFeeBand(sample, '8-plus')).toBe(true)
    expect(matchesFeeBand(sample, 'under-3')).toBe(false)
  })

  it('treats a range that straddles a boundary as matching both bands', () => {
    const straddler = { ...sample, annualFeeMin: 480_000, annualFeeMax: 520_000 }
    expect(matchesFeeBand(straddler, '3-5')).toBe(true)
    expect(matchesFeeBand(straddler, '5-8')).toBe(true)
    expect(matchesFeeBand(straddler, 'under-3')).toBe(false)
  })
})

describe('filterSchools', () => {
  it('returns every school for empty filters', () => {
    expect(filterSchools(SCHOOLS, EMPTY_FILTERS)).toHaveLength(SCHOOLS.length)
  })

  it('combines filters with AND across groups', () => {
    const result = filterSchools(SCHOOLS, {
      ...EMPTY_FILTERS,
      genders: ["Girls' school"],
      scholarshipsOnly: true,
    })
    expect(result.length).toBeGreaterThan(0)
    expect(result.every((school) => school.gender === "Girls' school" && school.scholarships)).toBe(true)
  })

  it('treats multiple values inside one group as OR', () => {
    const both = filterSchools(SCHOOLS, { ...EMPTY_FILTERS, boards: ['IB', 'ICSE'] })
    const ib = filterSchools(SCHOOLS, { ...EMPTY_FILTERS, boards: ['IB'] })
    const icse = filterSchools(SCHOOLS, { ...EMPTY_FILTERS, boards: ['ICSE'] })
    expect(both.length).toBeGreaterThanOrEqual(Math.max(ib.length, icse.length))
    expect(new Set(both.map((school) => school.slug))).toEqual(
      new Set([...ib, ...icse].map((school) => school.slug)),
    )
  })

  it('filters by the grades a school covers', () => {
    const result = filterSchools(SCHOOLS, { ...EMPTY_FILTERS, grade: 12 })
    expect(result.length).toBeGreaterThan(0)
    expect(result.every((school) => school.gradesTo >= 12)).toBe(true)
  })

  it('can return an empty list, which the UI must handle', () => {
    const result = filterSchools(SCHOOLS, { ...EMPTY_FILTERS, q: 'no-such-school-name' })
    expect(result).toEqual([])
  })

  it('finds a known girls school by state and scholarship', () => {
    const result = filterSchools(SCHOOLS, {
      ...EMPTY_FILTERS,
      state: girlsSchool.state,
      genders: ["Girls' school"],
    })
    expect(result.map((school) => school.slug)).toContain(girlsSchool.slug)
  })
})

describe('coversGrade', () => {
  it('is inclusive at both ends', () => {
    expect(coversGrade(sample, sample.gradesFrom)).toBe(true)
    expect(coversGrade(sample, sample.gradesTo)).toBe(true)
    expect(coversGrade(sample, sample.gradesFrom - 1)).toBe(false)
    expect(coversGrade(sample, sample.gradesTo + 1)).toBe(false)
  })
})

describe('sortSchools', () => {
  it('sorts by fee without mutating the input', () => {
    const input = [...SCHOOLS]
    const sorted = sortSchools(input, 'fee-low')
    expect(input).toEqual(SCHOOLS)
    for (let i = 1; i < sorted.length; i += 1) {
      expect(sorted[i - 1]!.annualFeeMin).toBeLessThanOrEqual(sorted[i]!.annualFeeMin)
    }
  })

  it('reverses with fee-high', () => {
    const low = sortSchools(SCHOOLS, 'fee-low').map((school) => school.slug)
    const high = sortSchools(SCHOOLS, 'fee-high').map((school) => school.slug)
    expect(high).toEqual([...low].reverse())
  })

  it('sorts by name and by founding year', () => {
    const byName = sortSchools(SCHOOLS, 'name').map((school) => school.name)
    expect(byName).toEqual([...byName].sort((a, b) => a.localeCompare(b)))
    const byYear = sortSchools(SCHOOLS, 'founded').map((school) => school.foundedYear)
    expect(byYear).toEqual([...byYear].sort((a, b) => a - b))
  })

  it('keeps the curated order for the default sort', () => {
    expect(sortSchools(SCHOOLS, 'default')).toEqual(SCHOOLS)
  })
})

describe('URL round trip', () => {
  it('restores exactly what it serialised', () => {
    const filters = {
      q: 'IB coimbatore',
      boards: ['IB' as const, 'CBSE' as const],
      boardingTypes: ['Full boarding' as const],
      genders: ["Girls' school" as const],
      state: 'Tamil Nadu',
      feeBand: '8-plus' as const,
      grade: 9,
      scholarshipsOnly: true,
    }
    const params = filtersToParams(filters, 'fee-low')
    expect(parseFilters(params)).toEqual(filters)
    expect(parseSort(params.get('sort'))).toBe('fee-low')
  })

  it('ignores junk instead of throwing', () => {
    const params = new URLSearchParams('board=IB,NOT_A_BOARD&grade=99&fee=nonsense&sort=sideways')
    const parsed = parseFilters(params)
    expect(parsed.boards).toEqual(['IB'])
    expect(parsed.grade).toBeNull()
    expect(parsed.feeBand).toBe('')
    expect(parseSort(params.get('sort'))).toBe('default')
  })

  it('omits defaults from the URL so clean links stay clean', () => {
    expect(filtersToParams(EMPTY_FILTERS).toString()).toBe('')
  })
})

describe('active filter counting', () => {
  it('counts groups, not individual ticks', () => {
    expect(countActiveFilters(EMPTY_FILTERS)).toBe(0)
    expect(countActiveFilters({ ...EMPTY_FILTERS, boards: ['IB', 'CBSE'] })).toBe(1)
    expect(countActiveFilters({ ...EMPTY_FILTERS, boards: ['IB'], state: 'Goa', grade: 6 })).toBe(3)
  })
})

describe('toggleValue', () => {
  it('adds, removes and never mutates', () => {
    const original = ['IB'] as const
    expect(toggleValue(original, 'CBSE')).toEqual(['IB', 'CBSE'])
    expect(toggleValue(original, 'IB')).toEqual([])
    expect(original).toEqual(['IB'])
  })
})

describe('empty-result guidance', () => {
  it('lists only the filters that are on, in a readable order', () => {
    const groups = activeFilterGroups({
      ...EMPTY_FILTERS,
      q: ' panchgani ',
      boards: ['ICSE'],
      feeBand: '3-5',
      scholarshipsOnly: true,
    })
    expect(groups.map((group) => group.key)).toEqual(['q', 'board-ICSE', 'fee', 'scholarship'])
    expect(groups[0]!.label).toBe('the search “panchgani”')
    expect(groups[1]!.label).toBe('the board filter (ICSE)')
    expect(groups[2]!.label).toBe('the fee filter (₹3–5 lakh)')
    expect(groups[3]!.label).toBe('the scholarships-only filter')
  })

  it('produces no groups when nothing is filtered', () => {
    expect(activeFilterGroups(EMPTY_FILTERS)).toEqual([])
  })

  it('removes exactly one value from the removed group', () => {
    const filters = {
      ...EMPTY_FILTERS,
      boards: ['IB' as const, 'CBSE' as const],
      genders: ["Girls' school" as const],
    }
    const groups = activeFilterGroups(filters)
    const ib = groups.find((group) => group.key === 'board-IB')!
    expect(ib.without.boards).toEqual(['CBSE'])
    expect(ib.without.genders).toEqual(["Girls' school"])
  })

  it('suggests the filter whose removal shows the most schools', () => {
    // "shillong" matches nothing; the board filter alone still leaves schools.
    const filters = { ...EMPTY_FILTERS, q: 'shillong', boards: ['IB' as const] }
    const relaxation = suggestRelaxation(SCHOOLS, filters)
    expect(relaxation).not.toBeNull()
    expect(relaxation!.label).toBe('the search “shillong”')
    expect(relaxation!.remaining).toBe(SCHOOLS.filter((s) => s.boards.includes('IB')).length)
  })

  it('returns null rather than lying when no single removal helps', () => {
    const filters = { ...EMPTY_FILTERS, q: 'shillong', state: 'Goa' }
    expect(suggestRelaxation(SCHOOLS, filters)).toBeNull()
  })

  it('joins labels for a sentence', () => {
    expect(joinLabels([])).toBe('')
    expect(joinLabels(['a'])).toBe('a')
    expect(joinLabels(['a', 'b'])).toBe('a and b')
    expect(joinLabels(['a', 'b', 'c'])).toBe('a, b and c')
  })
})
