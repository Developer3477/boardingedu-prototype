import { isSupabaseConfigured, supabaseEndpoint, supabasePublicKey } from '@/lib/supabase'

/**
 * Whether this project is still handing out new accounts.
 *
 * The answer lives in Supabase Auth, not in the bundle: the project owner can
 * close sign-ups from the dashboard, and a deployment that hardcoded "open"
 * would go on advertising a form that answers `signup_disabled`. GoTrue
 * publishes the flag on its public settings endpoint, so the app asks once and
 * remembers the answer for the session.
 *
 * Three states, not two: `unknown` means nobody has answered yet (no Supabase
 * configuration, a failed request, or a slow one). Everything that links to the
 * sign-up form treats `unknown` exactly as it always did — this is an
 * improvement to the copy, never a gate on the page.
 */
export type SignupState = 'unknown' | 'open' | 'closed'

/** Reads GoTrue's public settings payload. Pure, so the awkward cases are testable. */
export function readSignupState(payload: unknown): SignupState {
  if (typeof payload !== 'object' || payload === null) return 'unknown'
  const value = (payload as Record<string, unknown>).disable_signup
  if (value === true) return 'closed'
  if (value === false) return 'open'
  return 'unknown'
}

let cached: SignupState = 'unknown'
let inFlight: Promise<SignupState> | null = null

/**
 * `baseUrl` exists for the tests, the same way `authRedirectUrl` takes a `base`:
 * one argument, no environment, no mocking of `import.meta.env`.
 */
export async function loadSignupState(baseUrl?: string): Promise<SignupState> {
  if (cached !== 'unknown') return cached

  const url = baseUrl ?? supabaseEndpoint
  if (!url) return 'unknown'

  if (!inFlight) {
    const root = url.endsWith('/') ? url.slice(0, -1) : url
    // Same apikey header the client sends; the settings payload itself is public.
    const headers = isSupabaseConfigured ? { apikey: supabasePublicKey } : undefined
    inFlight = fetch(`${root}/auth/v1/settings`, { headers })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        cached = readSignupState(payload)
        return cached
      })
      .catch((): SignupState => 'unknown')
      .finally(() => {
        inFlight = null
      })
  }

  return inFlight
}

/** Test seam: the cache is per page load, and a test file loads several pages. */
export function resetSignupState(): void {
  cached = 'unknown'
  inFlight = null
}
