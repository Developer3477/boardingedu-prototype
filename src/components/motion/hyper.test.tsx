// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CampusOrbit } from '@/components/motion/CampusOrbit'
import { Flipbook } from '@/components/motion/Flipbook'
import { IsoScene } from '@/components/motion/IsoScene'
import { KineticHeadline } from '@/components/motion/KineticHeadline'
import { Mascot } from '@/components/motion/Mascot'
import { ScrollyProgress } from '@/components/motion/ScrollyProgress'

/**
 * The hyper-dynamic layer has one promise that must survive every effect: with
 * motion off, the same content is on the page, in the same order, in its final
 * position. These tests hold that line for the pieces where it is easiest to
 * break — word-split headings, stepped frames, a 3D canvas, and a scroll marker.
 */

function stubReducedMotion(reduce: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: (query: string) => ({
      matches: reduce && query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  })
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('KineticHeadline', () => {
  it('keeps every word, and the spaces between them, as real text', () => {
    stubReducedMotion(false)
    render(
      <KineticHeadline
        parts={[{ text: 'Choose a boarding school' }, { text: 'with fewer guesses.', accent: true }]}
      />,
    )

    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Choose a boarding school with fewer guesses.',
    )
    // The accessible name is built from the parts, so a reader hears one
    // sentence rather than seven fragments.
    expect(heading.getAttribute('aria-label')).toBe('Choose a boarding school with fewer guesses.')
  })

  it('renders no motion wrappers at all when the build says motion off', () => {
    vi.stubEnv('VITE_MOTION', 'off')
    stubReducedMotion(false)

    const { container } = render(<KineticHeadline as="h2" parts={[{ text: 'No motion here' }]} />)
    const heading = screen.getByRole('heading', { level: 2 })

    expect(heading.textContent).toBe('No motion here')
    // Without motion the words are plain spans: no inline transform, no opacity.
    expect(container.querySelector('[style*="transform"]')).toBeNull()
    expect(container.querySelector('[style*="opacity"]')).toBeNull()
  })
})

describe('Flipbook', () => {
  it('renders one frame per step and shows the first one without motion', () => {
    vi.stubEnv('VITE_MOTION', 'off')
    stubReducedMotion(false)

    render(<Flipbook className="h-11 w-16" label="A school run" duration={1200} />)

    const frames = document.querySelectorAll('.flip-frame')
    expect(frames).toHaveLength(6)
    expect(frames[0]?.getAttribute('data-frame')).toBe('0')
    expect(screen.getByRole('img', { name: 'A school run' })).toBeTruthy()
  })
})

describe('IsoScene', () => {
  it('draws every tile when there is nothing to animate with', () => {
    vi.stubEnv('VITE_MOTION', 'off')
    stubReducedMotion(false)

    const { container } = render(<IsoScene />)
    const tiles = container.querySelectorAll('.iso-tile')

    expect(tiles.length).toBeGreaterThan(4)
    for (const tile of tiles) expect(tile.getAttribute('data-drawn')).toBe('true')
  })
})

describe('CampusOrbit', () => {
  it('falls back to the flat drawing when motion is off, and never throws without WebGL', () => {
    vi.stubEnv('VITE_MOTION', 'off')
    stubReducedMotion(false)

    render(<CampusOrbit />)

    expect(screen.getByTestId('campus-orbit')).toBeTruthy()
    // jsdom has no WebGL, so this also proves the failure path is silent.
    expect(document.querySelector('canvas')).toBeNull()
    // The still is present, so the card is never an empty rectangle.
    expect(document.querySelectorAll('.iso-tile').length).toBeGreaterThan(4)
  })
})

describe('ScrollyProgress', () => {
  it('names the step a thumb is looking at', () => {
    stubReducedMotion(true)
    render(<ScrollyProgress count={5} current={2} />)

    expect(screen.getByText('Step 3 of 5')).toBeTruthy()
  })
})

describe('Mascot', () => {
  it('is decoration: hidden from assistive technology', () => {
    stubReducedMotion(false)
    render(<Mascot mood="wave" />)

    const svg = document.querySelector('.mascot')
    expect(svg?.getAttribute('aria-hidden')).toBe('true')
  })
})
