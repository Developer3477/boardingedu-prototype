import { describe, expect, it, vi } from 'vitest'
import {
  AUTH_STORAGE_KEY,
  clearStoredSessions,
  signOutEverywhere,
  type SignOutClient,
  type SignOutStorage,
} from '@/lib/signOut'

/** A localStorage stand-in: a Map that remembers the names it was asked to drop. */
function fakeStorage(initial: Record<string, string>) {
  const data = new Map(Object.entries(initial))
  const removed: string[] = []
  const storage: SignOutStorage = {
    get length() {
      return data.size
    },
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => {
      removed.push(key)
      data.delete(key)
    },
  }
  return { storage, removed, data }
}

function failingClient(): SignOutClient {
  return {
    auth: {
      signOut: vi.fn(async () => {
        throw new Error('Failed to fetch')
      }),
    },
  }
}

describe('signOutEverywhere', () => {
  it('does not ask for a second revoke when the first one worked', async () => {
    const signOut = vi.fn(async () => ({ error: null }))
    const { storage, removed } = fakeStorage({ 'sb-abc-auth-token': '{"token":1}', theme: 'dark' })

    const result = await signOutEverywhere({ auth: { signOut } }, storage)

    expect(result.revoked).toBe(true)
    expect(signOut).toHaveBeenCalledTimes(1)
    // Only the session key goes; unrelated preferences survive.
    expect(removed).toEqual(['sb-abc-auth-token'])
  })

  it('falls back to a local revoke when the network call throws', async () => {
    const signOut = vi
      .fn<SignOutClient['auth']['signOut']>()
      .mockRejectedValueOnce(new Error('Failed to fetch'))
      .mockResolvedValueOnce({ error: null })
    const { storage } = fakeStorage({ 'sb-abc-auth-token': '{"token":1}' })

    const result = await signOutEverywhere({ auth: { signOut } }, storage)

    expect(signOut).toHaveBeenNthCalledWith(2, { scope: 'local' })
    expect(result.revoked).toBe(true)
  })

  it('still signs this browser out when the server refuses both times', async () => {
    const { storage, removed } = fakeStorage({ 'sb-abc-auth-token': '{"token":1}' })

    const result = await signOutEverywhere(failingClient(), storage)

    expect(result.revoked).toBe(false)
    expect(result.localCleared).toBe(1)
    expect(removed).toEqual(['sb-abc-auth-token'])
  })

  it('treats a returned error like a failure, not a success', async () => {
    const signOut = vi
      .fn<SignOutClient['auth']['signOut']>()
      .mockResolvedValueOnce({ error: { message: 'session_not_found' } })
      .mockResolvedValueOnce({ error: null })
    const { storage } = fakeStorage({})

    const result = await signOutEverywhere({ auth: { signOut } }, storage)

    expect(signOut).toHaveBeenCalledTimes(2)
    expect(result.revoked).toBe(true)
  })
})

describe('clearStoredSessions', () => {
  it('matches per-project auth keys and leaves everything else alone', () => {
    const { storage, removed } = fakeStorage({
      'sb-kejgfsfqkpxdpavfwuvv-auth-token': 'a',
      'sb-otherproject-auth-token': 'b',
      'sb-keep-auth-token-code-verifier': 'c',
      'compare-list': '["a"]',
    })

    expect(clearStoredSessions(storage)).toBe(2)
    expect(removed).toEqual(['sb-kejgfsfqkpxdpavfwuvv-auth-token', 'sb-otherproject-auth-token'])
  })

  it('survives a browser with no storage at all', () => {
    expect(clearStoredSessions(null)).toBe(0)
  })

  it('has a pattern that only accepts supabase session keys', () => {
    expect(AUTH_STORAGE_KEY.test('sb-abc123-auth-token')).toBe(true)
    expect(AUTH_STORAGE_KEY.test('sb-abc123-auth-token-code-verifier')).toBe(false)
    expect(AUTH_STORAGE_KEY.test('auth-token')).toBe(false)
  })
})
