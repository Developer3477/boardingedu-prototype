import { BOARDS, BOARDING_TYPES, GENDERS, type Board, type BoardingType, type Gender, type School } from '@/types/school'

/**
 * Pure search/filter/sort logic for the school directory.
 * Kept free of React and of the DOM so it can be unit tested directly.
 */

export const FEE_BANDS = [
  { id: 'under-3', label: 'Under ₹3 lakh', min: 0, max: 300_000 },
  { id: '3-5', label: '₹3–5 lakh', min: 300_000, max: 500_000 },
  { id: '5-8', label: '₹5–8 lakh', min: 500_000, max: 800_000 },
  { id: '8-plus', label: '₹8 lakh and above', min: 800_000, max: Number.POSITIVE_INFINITY },
] as const

export type FeeBandId = (typeof FEE_BANDS)[number]['id']

export const SORT_OPTIONS = [
  { id: 'default', label: 'Curated order' },
  { id: 'fee-low', label: 'Fees: low to high' },
  { id: 'fee-high', label: 'Fees: high to low' },
  { id: 'name', label: 'School name (A–Z)' },
  { id: 'founded', label: 'Longest established' },
] as const

export type SortId = (typeof SORT_OPTIONS)[number]['id']

export interface SchoolFilters {
  q: string
  boards: Board[]
  boardingTypes: BoardingType[]
  genders: Gender[]
  /** Empty string means "any state". */
  state: string
  /** `''` means any fee band. */
  feeBand: FeeBandId | ''
  /** A class number the school must cover, or `null` for any. */
  grade: number | null
  scholarshipsOnly: boolean
}

export const EMPTY_FILTERS: SchoolFilters = {
  q: '',
  boards: [],
  boardingTypes: [],
  genders: [],
  state: '',
  feeBand: '',
  grade: null,
  scholarshipsOnly: false,
}

export function getFeeBand(id: string): (typeof FEE_BANDS)[number] | undefined {
  return FEE_BANDS.find((band) => band.id === id)
}

/** A school matches a fee band when its annual fee range overlaps the band. */
export function matchesFeeBand(school: School, bandId: FeeBandId): boolean {
  const band = getFeeBand(bandId)
  if (!band) return true
  return school.annualFeeMin <= band.max && school.annualFeeMax >= band.min
}

export function matchesQuery(school: School, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (needle === '') return true
  const haystack = [
    school.name,
    school.city,
    school.state,
    school.region,
    ...school.boards,
    school.boardingType,
    school.gender,
  ]
    .join(' ')
    .toLowerCase()
  return needle
    .split(/\s+/)
    .every((token) => haystack.includes(token))
}

export function coversGrade(school: School, grade: number): boolean {
  return grade >= school.gradesFrom && grade <= school.gradesTo
}

export function filterSchools(schools: readonly School[], filters: SchoolFilters): School[] {
  return schools.filter((school) => {
    if (!matchesQuery(school, filters.q)) return false
    if (filters.boards.length > 0 && !filters.boards.some((board) => school.boards.includes(board))) {
      return false
    }
    if (filters.boardingTypes.length > 0 && !filters.boardingTypes.includes(school.boardingType)) {
      return false
    }
    if (filters.genders.length > 0 && !filters.genders.includes(school.gender)) return false
    if (filters.state !== '' && school.state !== filters.state) return false
    if (filters.feeBand !== '' && !matchesFeeBand(school, filters.feeBand)) return false
    if (filters.grade !== null && !coversGrade(school, filters.grade)) return false
    if (filters.scholarshipsOnly && !school.scholarships) return false
    return true
  })
}

export function sortSchools(schools: readonly School[], sort: SortId): School[] {
  const copy = [...schools]
  switch (sort) {
    case 'fee-low':
      return copy.sort((a, b) => a.annualFeeMin - b.annualFeeMin || a.name.localeCompare(b.name))
    case 'fee-high':
      return copy.sort((a, b) => b.annualFeeMin - a.annualFeeMin || a.name.localeCompare(b.name))
    case 'name':
      return copy.sort((a, b) => a.name.localeCompare(b.name))
    case 'founded':
      return copy.sort((a, b) => a.foundedYear - b.foundedYear || a.name.localeCompare(b.name))
    case 'default':
      return copy
  }
}

export function toggleValue<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
}

/** Number of filter groups in use. Used for the mobile "Filters" badge. */
export function countActiveFilters(filters: SchoolFilters): number {
  let count = 0
  if (filters.q.trim() !== '') count += 1
  if (filters.boards.length > 0) count += 1
  if (filters.boardingTypes.length > 0) count += 1
  if (filters.genders.length > 0) count += 1
  if (filters.state !== '') count += 1
  if (filters.feeBand !== '') count += 1
  if (filters.grade !== null) count += 1
  if (filters.scholarshipsOnly) count += 1
  return count
}

export function hasActiveFilters(filters: SchoolFilters): boolean {
  return countActiveFilters(filters) > 0
}

/* ------------------------------------------------------------------ *
 * URL serialisation
 * Filters live in the query string so results are shareable, refreshable
 * and survive the browser back button.
 * ------------------------------------------------------------------ */

function readList<T extends string>(raw: string | null, allowed: readonly T[]): T[] {
  if (!raw) return []
  return raw
    .split(',')
    .map((value) => value.trim())
    .filter((value): value is T => (allowed as readonly string[]).includes(value))
}

export function parseFilters(params: URLSearchParams): SchoolFilters {
  const gradeRaw = Number.parseInt(params.get('grade') ?? '', 10)
  const gradeValid = Number.isInteger(gradeRaw) && gradeRaw >= 1 && gradeRaw <= 12
  const feeRaw = params.get('fee') ?? ''

  return {
    q: params.get('q') ?? '',
    boards: readList(params.get('board'), BOARDS),
    boardingTypes: readList(params.get('boarding'), BOARDING_TYPES),
    genders: readList(params.get('gender'), GENDERS),
    state: params.get('state') ?? '',
    feeBand: getFeeBand(feeRaw) ? (feeRaw as FeeBandId) : '',
    grade: gradeValid ? gradeRaw : null,
    scholarshipsOnly: params.get('scholarship') === '1',
  }
}

export function filtersToParams(filters: SchoolFilters, sort: SortId = 'default'): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.q.trim() !== '') params.set('q', filters.q.trim())
  if (filters.boards.length > 0) params.set('board', filters.boards.join(','))
  if (filters.boardingTypes.length > 0) params.set('boarding', filters.boardingTypes.join(','))
  if (filters.genders.length > 0) params.set('gender', filters.genders.join(','))
  if (filters.state !== '') params.set('state', filters.state)
  if (filters.feeBand !== '') params.set('fee', filters.feeBand)
  if (filters.grade !== null) params.set('grade', String(filters.grade))
  if (filters.scholarshipsOnly) params.set('scholarship', '1')
  if (sort !== 'default') params.set('sort', sort)
  return params
}

export function parseSort(raw: string | null): SortId {
  return SORT_OPTIONS.some((option) => option.id === raw) ? (raw as SortId) : 'default'
}

/* ------------------------------------------------------------------ *
 * Guidance when a search returns nothing
 *
 * An empty page that says "no results" is a dead end. These helpers name the
 * filters that are actually on, and work out which single filter is costing the
 * most results — computed from the data, not guessed.
 * ------------------------------------------------------------------ */

export interface ActiveFilterGroup {
  key: string
  /** Reads naturally inside a sentence: "Removing board IB would show 4 schools." */
  label: string
  /** The same filters with just this one value removed. */
  without: SchoolFilters
}

export function activeFilterGroups(filters: SchoolFilters): ActiveFilterGroup[] {
  const groups: ActiveFilterGroup[] = []

  if (filters.q.trim() !== '') {
    groups.push({
      key: 'q',
      label: `the search “${filters.q.trim()}”`,
      without: { ...filters, q: '' },
    })
  }

  for (const board of filters.boards) {
    groups.push({
      key: `board-${board}`,
      label: `the board filter (${board})`,
      without: { ...filters, boards: filters.boards.filter((value) => value !== board) },
    })
  }

  for (const type of filters.boardingTypes) {
    groups.push({
      key: `boarding-${type}`,
      label: `the boarding filter (${type})`,
      without: {
        ...filters,
        boardingTypes: filters.boardingTypes.filter((value) => value !== type),
      },
    })
  }

  for (const gender of filters.genders) {
    groups.push({
      key: `gender-${gender}`,
      label: `the gender filter (${gender === "Girls' school" ? 'girls only' : gender === "Boys' school" ? 'boys only' : 'co-educational'})`,
      without: { ...filters, genders: filters.genders.filter((value) => value !== gender) },
    })
  }

  if (filters.state !== '') {
    groups.push({
      key: 'state',
      label: `the state filter (${filters.state})`,
      without: { ...filters, state: '' },
    })
  }

  if (filters.feeBand !== '') {
    const band = getFeeBand(filters.feeBand)
    groups.push({
      key: 'fee',
      label: `the fee filter (${band?.label ?? filters.feeBand})`,
      without: { ...filters, feeBand: '' },
    })
  }

  if (filters.grade !== null) {
    groups.push({
      key: 'grade',
      label: `the class filter (Class ${filters.grade})`,
      without: { ...filters, grade: null },
    })
  }

  if (filters.scholarshipsOnly) {
    groups.push({
      key: 'scholarship',
      label: 'the scholarships-only filter',
      without: { ...filters, scholarshipsOnly: false },
    })
  }

  return groups
}

export interface Relaxation {
  label: string
  /** How many schools would show if only this filter were removed. */
  remaining: number
  without: SchoolFilters
}

/**
 * The single filter whose removal would show the most schools, or `null` when
 * removing any one filter still leaves nothing (in which case advice to remove
 * one would be a lie).
 */
export function suggestRelaxation(
  schools: readonly School[],
  filters: SchoolFilters,
): Relaxation | null {
  let best: Relaxation | null = null

  for (const group of activeFilterGroups(filters)) {
    const remaining = filterSchools(schools, group.without).length
    if (remaining > 0 && (best === null || remaining > best.remaining)) {
      best = { label: group.label, remaining, without: group.without }
    }
  }

  return best
}

/** "a, b and c" — used to list active filters in one sentence. */
export function joinLabels(labels: readonly string[]): string {
  if (labels.length === 0) return ''
  if (labels.length === 1) return labels[0] ?? ''
  return `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`
}
