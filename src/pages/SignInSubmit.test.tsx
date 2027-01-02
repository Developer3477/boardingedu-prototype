// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '@/App'

/**
 * The submit path with a stand-in client, so the form's behaviour can be tested
 * without a database: local validation first, then one call, then a message
 * worth reading.
 */
const mocks = vi.hoisted(() => {
  const signInWithPassword = vi.fn()
  return {
    signInWithPassword,
    unsubscribe: vi.fn(),
  }
})

vi.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: true,
  // The two public values `signups.ts` fetches the settings endpoint with.
  supabaseEndpoint: '',
  supabasePublicKey: '',
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: mocks.unsubscribe } } }),
      signInWithPassword: mocks.signInWithPassword,
      signOut: async () => ({ revoked: true, localCleared: 1 }),
    },
    from: () => ({
      select: () => ({ eq: () => ({ single: async () => ({ data: null, error: null }) }) }),
    }),
  },
}))

function goToSignIn() {
  window.history.pushState({}, '', '/signin')
}

describe('sign in form', () => {
  beforeEach(() => {
    goToSignIn()
    mocks.signInWithPassword.mockReset()
  })

  it('checks the fields itself before calling Supabase', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Enter your email address.')).toBeInTheDocument()
    expect(mocks.signInWithPassword).not.toHaveBeenCalled()
  })

  it('shows the wrong-password case in plain language and stays on the form', async () => {
    mocks.signInWithPassword.mockResolvedValue({
      data: { session: null, user: null },
      error: { code: 'invalid_credentials', message: 'Invalid login credentials' },
    })

    const user = userEvent.setup()
    render(<App />)

    await user.type(await screen.findByLabelText('Email address'), 'demo.parent@example.com')
    await user.type(screen.getByLabelText('Password'), 'not-the-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/do not match an account/i)
    expect(mocks.signInWithPassword).toHaveBeenCalledWith({
      email: 'demo.parent@example.com',
      password: 'not-the-password',
    })
    // Still on the form, with the button usable again.
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
  })

  it('disables the button while the request is in flight', async () => {
    let release: (value: unknown) => void = () => {}
    mocks.signInWithPassword.mockReturnValue(
      new Promise((resolve) => {
        release = resolve
      }),
    )

    const user = userEvent.setup()
    render(<App />)

    await user.type(await screen.findByLabelText('Email address'), 'demo.parent@example.com')
    await user.type(screen.getByLabelText('Password'), 'not-the-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    const busyButton = await screen.findByRole('button', { name: 'Signing in…' })
    expect(busyButton).toBeDisabled()
    expect(busyButton).toHaveAttribute('aria-busy', 'true')

    release({
      data: { session: null, user: null },
      error: { code: 'over_request_rate_limit', message: 'Request rate limit reached' },
    })
    expect(await screen.findByRole('alert')).toHaveTextContent(/Too many attempts/i)
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
  })
})
