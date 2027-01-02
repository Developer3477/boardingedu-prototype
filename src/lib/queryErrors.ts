/** Postgres and PostgREST errors, in sentences a person can act on. */
const CODE_MESSAGES: Record<string, string> = {
  '42501': 'You do not have access to that. If this looks wrong, check which account you are signed in as.',
  PGRST116: 'That record no longer exists, or you do not have access to it.',
  '22023': 'That change is not allowed from here.',
  '23503': 'That refers to something that no longer exists.',
  '23514': 'That value did not pass the database rules.',
  '23505': 'That already exists.',
  PGRST301: 'Your session has expired. Sign in again.',
  PGRST302: 'Your session has expired. Sign in again.',
}

function readString(source: unknown, key: string): string {
  if (typeof source !== 'object' || source === null) return ''
  const value = (source as Record<string, unknown>)[key]
  return typeof value === 'string' ? value : ''
}

/**
 * Supabase's own error text is sometimes useful ("This enquiry is already
 * marked offer.") and sometimes not ("new row violates row-level security
 * policy"). Keep the useful ones, translate the rest.
 */
export function describeQueryError(error: unknown): string {
  const code = readString(error, 'code')
  const message = readString(error, 'message')

  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(message)) {
    return 'We could not reach the database. Check your connection, then try again.'
  }
  if (/row-level security|permission denied/i.test(message)) {
    return CODE_MESSAGES['42501'] as string
  }
  // Raised by the RPCs in supabase/migrations on purpose: those messages are
  // written for a person, so pass them through.
  if (message && !/violates|constraint|duplicate key|invalid input syntax/i.test(message)) {
    return message
  }
  if (code && CODE_MESSAGES[code]) return CODE_MESSAGES[code] as string

  return 'Something went wrong talking to the database. Try again.'
}
