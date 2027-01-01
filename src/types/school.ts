/** Domain types for the BoardingEdu One prototype. */

export const BOARDS = [
  'CBSE',
  'ICSE',
  'IB',
  'Cambridge International',
  'State Board',
] as const

export type Board = (typeof BOARDS)[number]

export const BOARDING_TYPES = ['Full boarding', 'Weekly boarding', 'Day & boarding'] as const

export type BoardingType = (typeof BOARDING_TYPES)[number]

export const GENDERS = ['Co-educational', "Girls' school", "Boys' school"] as const

export type Gender = (typeof GENDERS)[number]

export const REGIONS = ['North', 'South', 'East', 'West'] as const

export type Region = (typeof REGIONS)[number]

export interface Highlight {
  title: string
  text: string
}

export interface KeyDate {
  label: string
  window: string
}

/**
 * A demo school. Every record in `src/data/schools.ts` is fictional.
 * `isDemo` is part of the type so no component can forget the label.
 */
export interface School {
  slug: string
  name: string
  city: string
  state: string
  region: Region
  boardingType: BoardingType
  gender: Gender
  boards: Board[]
  gradesFrom: number
  gradesTo: number
  /** Annual fee band, in Indian rupees per year. */
  annualFeeMin: number
  annualFeeMax: number
  foundedYear: number
  studentTeacherRatio: string
  maxClassSize: number
  campusAcres: number
  scholarships: boolean
  languages: string[]
  nearestAirport: string
  summary: string
  campusLife: string
  highlights: Highlight[]
  facilities: string[]
  admissionNote: string
  keyDates: KeyDate[]
  /** Index of the abstract line motif drawn on cards and profile headers. */
  motif: 0 | 1 | 2 | 3 | 4
  isDemo: true
}

export interface AdmissionStep {
  title: string
  detail: string
}
