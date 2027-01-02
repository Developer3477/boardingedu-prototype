// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from '@/App'

/**
 * Whole-app smoke test: mounts the real router, layout, header, footer and the
 * lazily loaded home page. If a provider is missing or a route throws, this fails.
 */
describe('App shell', () => {
  it('renders the layout and the home page', async () => {
    render(<App />)

    expect(
      await screen.findByRole('heading', { level: 1, name: /Choose a boarding school/i }),
    ).toBeInTheDocument()

    expect(screen.getAllByRole('navigation', { name: 'Main' }).length).toBeGreaterThan(0)
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Skip to content/i })).toHaveAttribute('href', '#main')
    expect(screen.getByText(/every school, fee and date shown here is fictional/i)).toBeInTheDocument()
  })
})
