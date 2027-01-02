import { BASE_PATH } from '@/lib/constants'

/**
 * Supabase Auth errors, in language a person can act on.
 *
 * The copy rules for this project apply here too: never blame the user, never
 * say "invalid" when a plain sentence works, and never show a raw error object
 * as the only explanation.
 */
const CODE_MESSAGES: Record<string, string> = {
  invalid_credentials: 'That email address and password do not match an account.',
  email_not_confirmed:
    'This email address has not been confirmed yet. Open the link we emailed you, then sign in.',
  user_already_exists: 'An account with this email address already exists. Sign in instead.',
  email_exists: 'An account with this email address already exists. Sign in instead.',
  weak_password: 'Choose a stronger password: at least 8 characters.',
  same_password: 'Choose a password you have not used on this account before.',
  over_email_send_rate_limit:
    'Too many emails have gone out in the last hour. Wait a little, then try once more. If you already have an account, sign in instead of signing up again.',
  over_request_rate_limit: 'Too many attempts in a short time. Wait a minute, then try again.',
  otp_expired: 'That link has expired or was already used. Request a fresh one.',
  session_not_found: 'That link has expired or was already used. Request a fresh one.',
  flow_state_not_found: 'That link has expired or was already used. Request a fresh one.',
  signup_disabled:
    'New accounts are closed on this preview. Sign in with an existing account — everything else stays open to browse.',
  email_address_invalid: 'That email address does not look valid. Check it and try again.',
  validation_failed: 'Check the values in the form and try again.',
}

function readString(source: unknown, key: string): string {
  if (typeof source !== 'object' || source === null) return ''
  const value = (source as Record<string, unknown>)[key]
  return typeof value === 'string' ? value : ''
}

/** Turns any thrown auth error into one sentence worth reading. */
export function describeAuthError(error: unknown): string {
  const code = readString(error, 'code')
  const mapped = code ? CODE_MESSAGES[code] : undefined
  if (mapped) return mapped

  const message = error instanceof Error ? error.message : readString(error, 'message')

  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(message)) {
    return 'We could not reach the account service. Check your connection and that the Supabase project is running, then try again.'
  }
  if (/rate limit|too many/i.test(message)) {
    return 'Too many attempts in a short time. Wait a minute, then try again.'
  }
  if (/invalid login credentials/i.test(message)) {
    return CODE_MESSAGES.invalid_credentials as string
  }
  if (/email not confirmed/i.test(message)) {
    return CODE_MESSAGES.email_not_confirmed as string
  }
  if (/jwt|token.*(expired|invalid)/i.test(message)) {
    return 'That link has expired or was already used. Request a fresh one.'
  }
  if (message) return `Something went wrong: ${message}`

  return 'Something went wrong. Try again, and if it keeps happening the Supabase project may be paused.'
}

export function validateEmail(value: string): string | null {
  const email = value.trim()
  if (!email) return 'Enter your email address.'
  // Deliberately loose: the address that matters is the one the email reaches.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'That email address is missing an @ or a domain.'
  return null
}

export const MIN_PASSWORD_LENGTH = 8

export function validatePassword(value: string): string | null {
  if (!value) return 'Enter a password.'
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters.`
  }
  return null
}

export function validatePasswordConfirmation(password: string, confirmation: string): string | null {
  if (!confirmation) return 'Repeat the password.'
  if (password !== confirmation) return 'The two passwords are not the same.'
  return null
}

/**
 * The URL Supabase sends people back to.
 *
 * The app routes with BrowserRouter, so the route is a real path:
 * `…/reset-password?code=…`, which is also the URL that has to be added to the
 * Supabase redirect allow-list. PKCE keeps the code in the query string, so no
 * hash is involved anywhere in the flow.
 *
 * `base` is a parameter so the two deployments (root on Vercel, subfolder on
 * Pages) can be tested without depending on the current build.
 */
export function authRedirectUrl(hashPath: string, base: string = BASE_PATH): string {
  const origin = typeof window === 'undefined' ? '' : window.location.origin
  const route = hashPath.startsWith('/') ? hashPath : `/${hashPath}`
  const prefix = base.endsWith('/') ? base.slice(0, -1) : base
  return `${origin}${prefix}${route}`
}
