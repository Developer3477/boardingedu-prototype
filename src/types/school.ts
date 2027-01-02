/** Domain types for Global Boardings. */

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

/**
 * A photograph for a listing.
 *
 * `alt` must begin with "Illustrative photograph" while the listing is fictional:
 * the picture shows a place that looks like the school, not the school. Naming
 * the actual subject ("...of a courtyard with sandstone arches") after that
 * prefix is what makes it useful to a screen reader without implying more than
 * the image can support.
 */
export interface SchoolPhoto {
  /** File stem in `public/images/schools/`, without the `-640`/`-1200` suffix. */
  stem: string
  alt: string
}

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
  /** Illustrative photograph. Absent means the card falls back to its motif plate. */
  photo?: SchoolPhoto
  isDemo: true
}

export interface AdmissionStep {
  title: string
  detail: string
}
