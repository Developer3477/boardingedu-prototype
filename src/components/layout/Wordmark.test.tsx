// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { HomeWordmarkLink, Wordmark } from '@/components/layout/Wordmark'
import { PRODUCT_NAME, PRODUCT_TAGLINE } from '@/lib/brand'

describe('Wordmark', () => {
  it('renders the product name in two parts and the positioning line', () => {
    const { container } = render(<Wordmark />)
    expect(container.textContent).toContain('Global')
    expect(container.textContent).toContain('Boardings')
    expect(container.textContent).toContain(PRODUCT_TAGLINE)
  })

  it('hides the mark from assistive technology, because the text is the name', () => {
    const { container } = render(<Wordmark />)
    const svg = container.querySelector('svg')
    expect(svg).not.toBeNull()
    expect(svg?.getAttribute('aria-hidden')).toBe('true')
  })

  it('labels the home link with the product name rather than the artwork', () => {
    render(
      <MemoryRouter>
        <HomeWordmarkLink />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: `${PRODUCT_NAME} home` })).toBeInTheDocument()
  })
})
