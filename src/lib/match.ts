import { SCHOOLS } from '@/data/schools'
import type { Board, BoardingType, School } from '@/types/school'

/**
 * Rule-based school matching, with every point explained.
 *
 * Two rules govern this file:
 *   1. A score is the sum of the factors it lists. There is no hidden term, so
 *      the UI can always say *why* a school scored what it did.
 *   2. Nothing here claims quality. The factors are facts from the demo dataset
 *      — boarding type, fee band, boards, class range, scholarships, class size
 *      — never a rating, a review or an outcome.
 */

export interface MatchAnswers {
  /** Year group the family is asking about. */
  entryClass: number | null
  boarding: BoardingType | 'either'
  /** Annual fee ceiling in rupees, or null for no limit. */
  feeCeiling: number | null
  board: Board | 'any'
  gender: School['gender'] | 'either'
  /** A state the family would move to, exactly as the dataset spells it. */
  state: string | null
  /** Ceiling on a school's maximum class size, or null for no opinion. */
  maxClassSize: number | null
  priorities: Priority[]
}

/**
 * The states the demo dataset actually contains, derived rather than typed out,
 * so the options can never drift from the listings.
 */
export const MATCH_STATES: string[] = [...new Set(SCHOOLS.map((school) => school.state))].sort(
  (a, b) => a.localeCompare(b),
)

/** Class-size ceilings offered in the quiz. Each one is a real ceiling, not a band. */
export const CLASS_SIZE_CEILINGS = [20, 25, 30] as const

export const PRIORITIES = ['scholarships', 'small-classes', 'languages', 'airport'] as const
export type Priority = (typeof PRIORITIES)[number]

export const PRIORITY_LABELS: Record<Priority, string> = {
  scholarships: 'Scholarships matter',
  'small-classes': 'Small classes',
  languages: 'More than one language taught',
  airport: 'Easy airport access',
}

export interface MatchFactor {
  id: string
  label: string
  /** Always describes the school's real value for this factor. */
  detail: string
  weight: number
  met: boolean
}

export type MatchBand = 'strong' | 'possible' | 'stretch'

export interface MatchResult {
  school: School
  /** 0–100. Sum of met weights over total weights. */
  score: number
  band: MatchBand
  factors: MatchFactor[]
  /** The factors that cost the most, for "why not this one". */
  misses: MatchFactor[]
}

export const EMPTY_ANSWERS: MatchAnswers = {
  entryClass: null,
  boarding: 'either',
  feeCeiling: null,
  board: 'any',
  gender: 'either',
  state: null,
  maxClassSize: null,
  priorities: [],
}

const WEIGHT = {
  class: 30,
  boarding: 20,
  fee: 25,
  board: 15,
  gender: 10,
  state: 15,
  classSize: 12,
  priority: 8,
} as const

function lakh(rupees: number): string {
  const value = rupees / 100_000
  return Number.isInteger(value) ? `${value}` : value.toFixed(1)
}

function feeDetail(school: School): string {
  return `₹${lakh(school.annualFeeMin)}–${lakh(school.annualFeeMax)} lakh a year`
}

/** Factors are built from the answers, so each result explains itself. */
export function scoreSchool(school: School, answers: MatchAnswers): MatchResult {
  const factors: MatchFactor[] = []

  if (answers.entryClass !== null) {
    const offers = school.gradesFrom <= answers.entryClass && answers.entryClass <= school.gradesTo
    factors.push({
      id: 'class',
      label: `Takes Class ${answers.entryClass}`,
      detail: `Classes ${school.gradesFrom}–${school.gradesTo}`,
      weight: WEIGHT.class,
      met: offers,
    })
  }

  if (answers.boarding !== 'either') {
    const met = school.boardingType === answers.boarding
    factors.push({
      id: 'boarding',
      label: `${answers.boarding} requested`,
      detail: school.boardingType,
      weight: WEIGHT.boarding,
      met,
    })
  }

  if (answers.feeCeiling !== null) {
    const met = school.annualFeeMin <= answers.feeCeiling
    factors.push({
      id: 'fee',
      label: `From ₹${lakh(answers.feeCeiling)} lakh or less`,
      detail: feeDetail(school),
      weight: WEIGHT.fee,
      met,
    })
  }

  if (answers.board !== 'any') {
    const met = school.boards.includes(answers.board)
    factors.push({
      id: 'board',
      label: `${answers.board} offered`,
      detail: school.boards.join(', '),
      weight: WEIGHT.board,
      met,
    })
  }

  if (answers.gender !== 'either') {
    const met = school.gender === answers.gender || school.gender === 'Co-educational'
    factors.push({
      id: 'gender',
      label: answers.gender === 'Co-educational' ? 'Co-educational' : answers.gender,
      detail: school.gender,
      weight: WEIGHT.gender,
      met,
    })
  }

  if (answers.state !== null) {
    const met = school.state === answers.state
    factors.push({
      id: 'state',
      label: `In ${answers.state}`,
      detail: `${school.city}, ${school.state}`,
      weight: WEIGHT.state,
      met,
    })
  }

  if (answers.maxClassSize !== null) {
    const met = school.maxClassSize <= answers.maxClassSize
    factors.push({
      id: 'class-size',
      label: `At most ${answers.maxClassSize} per class`,
      detail: `Maximum ${school.maxClassSize} students`,
      weight: WEIGHT.classSize,
      met,
    })
  }

  for (const priority of answers.priorities) {
    switch (priority) {
      case 'scholarships':
        factors.push({
          id: 'priority:scholarships',
          label: 'Scholarships available',
          detail: school.scholarships ? 'Offers scholarships' : 'No scholarship scheme listed',
          weight: WEIGHT.priority,
          met: school.scholarships,
        })
        break
      case 'small-classes':
        factors.push({
          id: 'priority:small-classes',
          label: 'Class size 20 or under',
          detail: `Maximum ${school.maxClassSize} students`,
          weight: WEIGHT.priority,
          met: school.maxClassSize <= 20,
        })
        break
      case 'languages':
        factors.push({
          id: 'priority:languages',
          label: 'Three or more languages',
          detail: school.languages.join(', '),
          weight: WEIGHT.priority,
          met: school.languages.length >= 3,
        })
        break
      case 'airport':
        factors.push({
          id: 'priority:airport',
          label: 'Airport within 30 km',
          detail: school.nearestAirport,
          weight: WEIGHT.priority,
          met: /(\b([0-9]|[12][0-9]|30))\s?km/.test(school.nearestAirport),
        })
        break
      default:
        // An unknown priority in a shared link is ignored rather than scored.
        break
    }
  }

  const total = factors.reduce((sum, factor) => sum + factor.weight, 0)
  const earned = factors.reduce((sum, factor) => sum + (factor.met ? factor.weight : 0), 0)
  const score = total === 0 ? 0 : Math.round((earned / total) * 100)

  const misses = factors
    .filter((factor) => !factor.met)
    .sort((a, b) => b.weight - a.weight)

  const band: MatchBand = score >= 85 ? 'strong' : score >= 60 ? 'possible' : 'stretch'

  return { school, score, band, factors, misses }
}

/**
 * Scores every school and sorts by score, then by name so the order is stable
 * between runs and identical links produce identical listings.
 */
export function matchSchools(
  answers: MatchAnswers,
  schools: School[] = SCHOOLS,
): MatchResult[] {
  return schools
    .map((school) => scoreSchool(school, answers))
    .sort((a, b) => b.score - a.score || a.school.name.localeCompare(b.school.name))
}

/** True when there is nothing to score yet — the page then shows the questions only. */
export function hasAnswers(answers: MatchAnswers): boolean {
  return (
    answers.entryClass !== null ||
    answers.boarding !== 'either' ||
    answers.feeCeiling !== null ||
    answers.board !== 'any' ||
    answers.gender !== 'either' ||
    answers.state !== null ||
    answers.maxClassSize !== null ||
    answers.priorities.length > 0
  )
}
