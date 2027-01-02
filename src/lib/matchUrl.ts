import {
  CLASS_SIZE_CEILINGS,
  EMPTY_ANSWERS,
  MATCH_STATES,
  PRIORITIES,
  type MatchAnswers,
  type Priority,
} from '@/lib/match'
import { BOARDS, type Board, type BoardingType, type Gender } from '@/types/school'

/**
 * Quiz answers in the URL, so a result can be shared, bookmarked or refreshed.
 * Only the answers are stored — never a result — so the same link always
 * produces the same ranking from the current dataset.
 */
const BOARDING_FROM_SLUG: Record<string, BoardingType> = {
  full: 'Full boarding',
  weekly: 'Weekly boarding',
  day: 'Day & boarding',
}

const SLUG_FROM_BOARDING: Record<BoardingType, string> = {
  'Full boarding': 'full',
  'Weekly boarding': 'weekly',
  'Day & boarding': 'day',
}

const GENDER_FROM_SLUG: Record<string, Gender> = {
  girls: "Girls' school",
  boys: "Boys' school",
  coed: 'Co-educational',
}

const SLUG_FROM_GENDER: Record<Gender, string> = {
  "Girls' school": 'girls',
  "Boys' school": 'boys',
  'Co-educational': 'coed',
}

function positiveInt(value: string | null, min: number, max: number): number | null {
  if (!value) return null
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed >= min && parsed <= max ? parsed : null
}

export function answersToParams(answers: MatchAnswers): URLSearchParams {
  const params = new URLSearchParams()
  if (answers.entryClass !== null) params.set('class', String(answers.entryClass))
  if (answers.boarding !== 'either') params.set('boarding', SLUG_FROM_BOARDING[answers.boarding])
  if (answers.feeCeiling !== null) params.set('fee', String(answers.feeCeiling))
  if (answers.board !== 'any') params.set('board', answers.board)
  if (answers.gender !== 'either') params.set('gender', SLUG_FROM_GENDER[answers.gender])
  if (answers.state !== null) params.set('state', answers.state)
  if (answers.maxClassSize !== null) params.set('classSize', String(answers.maxClassSize))
  if (answers.priorities.length) params.set('priorities', answers.priorities.join(','))
  return params
}

export function answersFromParams(params: URLSearchParams): MatchAnswers {
  const boarding = params.get('boarding')
  const gender = params.get('gender')
  const board = params.get('board')
  const fee = params.get('fee')
  const state = params.get('state')
  const classSize = params.get('classSize')

  const priorities = (params.get('priorities') ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter((value): value is Priority => (PRIORITIES as readonly string[]).includes(value))

  return {
    entryClass: positiveInt(params.get('class'), 1, 12),
    boarding: boarding && BOARDING_FROM_SLUG[boarding] ? BOARDING_FROM_SLUG[boarding]! : 'either',
    feeCeiling: fee && /^\d+$/.test(fee) ? Number(fee) : null,
    board: board && (BOARDS as readonly string[]).includes(board) ? (board as Board) : 'any',
    gender: gender && GENDER_FROM_SLUG[gender] ? GENDER_FROM_SLUG[gender]! : 'either',
    // A state that is not in the dataset is dropped rather than scored: an
    // unknown value in a shared link must not silently change every result.
    state: state && MATCH_STATES.includes(state) ? state : null,
    maxClassSize:
      classSize && (CLASS_SIZE_CEILINGS as readonly number[]).includes(Number(classSize))
        ? Number(classSize)
        : null,
    priorities: [...new Set(priorities)],
  }
}

/** A canonical query string for the current answers, or '' when there are none. */
export function answersToSearch(answers: MatchAnswers): string {
  const params = answersToParams(answers)
  return params.toString()
}

/**
 * A link to this result page. Like the compare link, it must survive both
 * routers: after the '#' under the hash router, in the real query otherwise.
 */
export function buildQuizShareUrl(answers: MatchAnswers, origin = ''): string {
  const search = answersToSearch(answers)
  const suffix = search ? `?${search}` : ''
  if (typeof window === 'undefined') return `${origin}${suffix}`

  const base = origin || window.location.origin
  const { pathname, hash } = window.location
  if (hash.startsWith('#/')) return `${base}${pathname}${hash.split('?')[0]}${suffix}`
  return `${base}${pathname}${suffix}`
}

export { EMPTY_ANSWERS }
