// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { App } from '@/App'

/**
 * Signed out, the registration page explains itself and offers the way in. It
 * never shows a form whose submit the database would refuse.
 */
vi.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabaseEndpoint: '',
  supabasePublicKey: '',
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
      signOut: async () => ({ revoked: true, localCleared: 0 }),
    },
    from: () => ({
      select: () => ({ order: async () => ({ data: [], error: null }) }),
    }),
  },
}))

describe('institute registration for a signed-out visitor', () => {
  it('asks for a sign-in, and says why', async () => {
    window.history.pushState({}, '', '/register-institute')
    render(<App />)

    expect(await screen.findByRole('heading', { level: 2, name: /Sign in first/i })).toBeInTheDocument()
    expect(screen.getByText(/needs an account behind it/i)).toBeInTheDocument()
    // The header pill and this card both point at the same route.
    const signInLinks = screen.getAllByRole('link', { name: 'Sign in' })
    expect(signInLinks.length).toBeGreaterThan(0)
    for (const link of signInLinks) expect(link).toHaveAttribute('href', '/signin')
    expect(screen.queryByRole('button', { name: /Send the request/i })).not.toBeInTheDocument()
  })

  it('is reachable from the footer without signing in', async () => {
    window.history.pushState({}, '', '/about')
    render(<App />)

    const footerLink = await screen.findByRole('link', { name: /Register your institute/i })
    expect(footerLink).toHaveAttribute('href', '/register-institute')
  })
})
