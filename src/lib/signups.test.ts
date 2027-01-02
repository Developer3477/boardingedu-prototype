import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadSignupState, readSignupState, resetSignupState } from '@/lib/signups'

const settings = (payload: unknown) => ({ ok: true, json: async () => payload })

describe('readSignupState', () => {
  it('reports closed when GoTrue says sign-ups are disabled', () => {
    expect(readSignupState({ disable_signup: true })).toBe('closed')
  })

  it('reports open when GoTrue says sign-ups are enabled', () => {
    expect(readSignupState({ disable_signup: false })).toBe('open')
  })

  it('stays unknown when the payload does not carry the flag', () => {
    expect(readSignupState({ external: { email: true } })).toBe('unknown')
    expect(readSignupState({ disable_signup: 'no' })).toBe('unknown')
  })

  it('stays unknown for junk, so a failed read never flips the UI', () => {
    expect(readSignupState(null)).toBe('unknown')
    expect(readSignupState(undefined)).toBe('unknown')
    expect(readSignupState('closed')).toBe('unknown')
  })
})

describe('loadSignupState', () => {
  beforeEach(() => {
    resetSignupState()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('asks the project settings endpoint once and caches the answer', async () => {
    const fetchMock = vi.fn().mockResolvedValue(settings({ disable_signup: true }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(loadSignupState('https://example.supabase.co/')).resolves.toBe('closed')
    await expect(loadSignupState('https://example.supabase.co/')).resolves.toBe('closed')

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://example.supabase.co/auth/v1/settings')
  })

  it('reports open when the project still takes new accounts', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(settings({ disable_signup: false })))
    await expect(loadSignupState('https://example.supabase.co')).resolves.toBe('open')
  })

  it('treats a rejected request as unknown rather than closed', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')))
    await expect(loadSignupState('https://example.supabase.co')).resolves.toBe('unknown')
  })

  it('treats an error response as unknown', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) }))
    await expect(loadSignupState('https://example.supabase.co')).resolves.toBe('unknown')
  })

  it('does not call the network when there is no project to ask', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    // No base URL and no configured client — the unconfigured-build case.
    await expect(loadSignupState()).resolves.toBe('unknown')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
