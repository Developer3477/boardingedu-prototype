// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SplitHeading } from '@/components/motion/SplitHeading'

const PARTS = [
  { text: 'Choose a boarding school' },
  { text: 'with fewer guesses.', className: 'text-mist' },
]

/**
 * The heading is split into one inline-block per word so each can rise from
 * behind a mask. That is a layout change with an accessibility risk attached, so
 * both halves of the risk are asserted here: the sentence must survive as text,
 * and it must survive as an *accessible name*.
 *
 * The second assertion is not theoretical. The first version of this component
 * computed an accessible name of "Chooseaboardingschoolwithfewerguesses." —
 * inline-block spans drop the whitespace-only nodes between them — which is why
 * the component now carries the plain sentence as `aria-label`.
 */
describe('SplitHeading', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('keeps the sentence as text, with its spaces', () => {
    const { container } = render(<SplitHeading parts={PARTS} />)
    expect(container.querySelector('h1')?.textContent).toBe(
      'Choose a boarding school with fewer guesses.',
    )
  })

  it('exposes the sentence as the accessible name', () => {
    render(<SplitHeading parts={PARTS} />)
    expect(
      screen.getByRole('heading', { level: 1, name: /Choose a boarding school with fewer guesses\./ }),
    ).toBeInTheDocument()
  })

  it('renders a plain heading when the visitor asked for reduced motion', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: query.includes('prefers-reduced-motion'),
          media: query,
          onchange: null,
          addEventListener: () => {},
          removeEventListener: () => {},
          addListener: () => {},
          removeListener: () => {},
          dispatchEvent: () => false,
        }) as unknown as MediaQueryList,
    )

    const { container } = render(<SplitHeading parts={PARTS} />)
    // No mask wrappers, no transforms: the plain element, not a frozen animation.
    expect(container.querySelectorAll('span[style]')).toHaveLength(0)
    expect(container.querySelector('h1')?.textContent).toBe(
      'Choose a boarding school with fewer guesses.',
    )
  })
})
