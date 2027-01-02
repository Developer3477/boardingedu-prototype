/**
 * Signing out has to work when the network does not.
 *
 * supabase-js defaults `signOut()` to *global* scope, which asks the Auth server
 * to revoke every session. If that request fails — offline, a stale refresh
 * token, a blocked third-party request — the promise rejects and the tokens
 * stay in `localStorage`. The user taps "Sign out", nothing changes, the next
 * page load restores the session, and the button is left spinning because the
 * exception skipped the code that turns it off again.
 *
 * So: try global, fall back to local scope, and in every case remove the stored
 * session ourselves. A sign-out that leaves the browser signed in is the bug
 * this file exists to prevent — reported from exactly that.
 */

export interface SignOutClient {
  auth: {
    signOut: (options?: { scope?: 'global' | 'local' | 'others' }) => Promise<{
      error: { message?: string } | null
    }>
  }
}

/** The shape of `localStorage` this needs; narrow so tests do not need jsdom. */
export interface SignOutStorage {
  readonly length: number
  key: (index: number) => string | null
  removeItem: (key: string) => void
}

/** supabase-js stores each project's session under `sb-<ref>-auth-token`. */
export const AUTH_STORAGE_KEY = /^sb-[-a-z0-9]+-auth-token$/i

/**
 * Removes every stored Supabase session, and nothing else. Returns how many keys
 * went, so a caller (or a test) can see that something really was cleared.
 */
export function clearStoredSessions(storage: SignOutStorage | null): number {
  if (!storage) return 0
  const doomed: string[] = []
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index)
    if (key && AUTH_STORAGE_KEY.test(key)) doomed.push(key)
  }
  for (const key of doomed) storage.removeItem(key)
  return doomed.length
}

export interface SignOutResult {
  /** True when a revoke call reported success (global or local scope). */
  revoked: boolean
  /** How many stored session keys were removed by this call. */
  localCleared: number
}

function readLocalStorage(): SignOutStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    // A browser with storage disabled still gets a working sign-out button; the
    // in-memory session is cleared by the auth provider either way.
    return null
  }
}

export async function signOutEverywhere(
  client: SignOutClient,
  storage: SignOutStorage | null = readLocalStorage(),
): Promise<SignOutResult> {
  let revoked = false

  try {
    const { error } = await client.auth.signOut()
    revoked = !error
  } catch {
    revoked = false
  }

  if (!revoked) {
    try {
      const { error } = await client.auth.signOut({ scope: 'local' })
      revoked = !error
    } catch {
      revoked = false
    }
  }

  // Unconditional: even if the server refused, this browser must stop claiming
  // to be signed in. `signOut()` normally clears these itself; this is the belt.
  const localCleared = clearStoredSessions(storage)

  return { revoked, localCleared }
}
