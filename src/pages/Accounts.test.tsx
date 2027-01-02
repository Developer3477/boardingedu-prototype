// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from '@/App'

/**
 * These tests run with no Supabase configuration at all — the same state as a
 * clone with no `.env`, or a deployment whose build had no variables. Every
 * account route has to explain itself instead of showing a form that cannot
 * work, and the public site has to be untouched.
 */
/** The app routes with BrowserRouter, so a test navigates with real history. */
function goTo(path: string) {
  window.history.pushState({}, '', path)
}

describe('accounts with no Supabase configuration', () => {
  beforeEach(() => {
    goTo('/')
  })

  it('explains that sign-in is switched off, rather than showing a dead form', async () => {
    goTo('/signin')
    render(<App />)

    expect(await screen.findByRole('heading', { level: 1, name: /Accounts are not switched on/i }))
      .toBeInTheDocument()
    expect(screen.getByText(/VITE_SUPABASE_URL/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Browse the schools/i })).toHaveAttribute(
      'href',
      '/schools',
    )
    expect(screen.queryByLabelText('Email address')).not.toBeInTheDocument()
  })

  it('sends the same explanation to the account page and the password pages', async () => {
    goTo('/app')
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: /Accounts are not switched on/i }))
      .toBeInTheDocument()
  })

  it('starts on the reset-password page without crashing when there is no client', async () => {
    goTo('/reset-password')
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: /Accounts are not switched on/i }))
      .toBeInTheDocument()
  })

  it('still renders the public directory, because it never waits for Supabase', async () => {
    goTo('/schools')
    render(<App />)
    expect(
      await screen.findByRole('heading', { level: 1, name: /Find a boarding school that fits/i }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Accounts are not switched on/i)).not.toBeInTheDocument()
  })
})
