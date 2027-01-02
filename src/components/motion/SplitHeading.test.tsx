// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SplitHeading } from '@/components/motion/SplitHeading'

/**
 * The bug these tests exist for: the heading is split into per-word
 * `inline-block` masks with `overflow: hidden`, and the separating space used to
 * be a child of the mask. Trailing whitespace inside such a block is clipped, so
 * the homepage rendered "Chooseaboardingschoolwithfewerguesses." — while the DOM
 * was perfect and `textContent` still contained every space. Only a human, or
 * `innerText` in a real browser, could see it.
 *
 * jsdom does no layout, so the unit test asserts the *structure* that makes the
 * clipping impossible: a space is a sibling of a mask, never inside one. The
 * browser-level assertion lives in `e2e/motion.spec.ts`, where `innerText` is
 * layout-aware and the original bug reproduces.
 */

const PARTS = [
  { text: 'Choose a boarding school' },
  { text: 'with fewer guesses.', className: 'text-mist' },
]

const SENTENCE = 'Choose a boarding school with fewer guesses.'

function stubMatchMedia(matches: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }))
}

describe('SplitHeading', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  describe('with motion enabled', () => {
    beforeEach(() => {
      // jsdom has no matchMedia, which the hook reads as "reduce motion".
      stubMatchMedia(false)
    })

    it('puts the space between the masks, never inside one', () => {
      render(<SplitHeading parts={PARTS} />)
      const heading = screen.getByRole('heading', { level: 1 })

      // The heading must alternate: text node, one space, text node, ...
      const nodes = Array.from(heading.childNodes).map((node) => ({
        space: node.nodeType === Node.TEXT_NODE ? (node.textContent ?? '') : null,
        words: node.nodeType === Node.TEXT_NODE ? null : (node.textContent ?? ''),
      }))

      const words = nodes.filter((node) => node.words !== null).map((node) => node.words)
      expect(words).toEqual(['Choose', 'a', 'boarding', 'school', 'with', 'fewer', 'guesses.'])

      // No mask may contain a space: that is the form that gets clipped.
      for (const word of words) {
        expect(word?.trim()).toBe(word)
      }

      // And every gap between masks is exactly one space.
      const spaces = nodes.filter((node) => node.space !== null).map((node) => node.space)
      expect(spaces).toEqual(Array(words.length - 1).fill(' '))
    })

    it('still spells the sentence for assistive technology', () => {
      render(<SplitHeading parts={PARTS} />)
      expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('aria-label', SENTENCE)
    })

    it('keeps the per-part colour classes on the words that came from that part', () => {
      const { container } = render(<SplitHeading parts={PARTS} />)
      const tinted = Array.from(container.querySelectorAll('.text-mist')).map((node) =>
        (node.textContent ?? '').trim(),
      )
      expect(tinted).toEqual(['with', 'fewer', 'guesses.'])
    })
  })

  describe('with reduced motion', () => {
    beforeEach(() => {
      stubMatchMedia(true)
    })

    it('renders plain text with real spaces and no animation wrappers', () => {
      const { container } = render(<SplitHeading parts={PARTS} />)
      expect(container.textContent).toBe(SENTENCE)
      expect(screen.getByRole('heading', { level: 1 })).not.toHaveAttribute('aria-label')
      expect(container.querySelectorAll('.overflow-hidden')).toHaveLength(0)
    })
  })
})
