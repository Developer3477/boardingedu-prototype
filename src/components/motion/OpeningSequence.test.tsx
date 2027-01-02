// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OpeningSequence, OPENING_DURATION_MS } from '@/components/motion/OpeningSequence'

function stubMatchMedia(reduceMotion: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: (query: string) => ({
      matches: reduceMotion && query.includes('prefers-reduced-motion'),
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

describe('OpeningSequence', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
    vi.useFakeTimers()
    stubMatchMedia(false)
  })

  afterEach(() => {
    vi.useRealTimers()
    // @ts-expect-error removing the stub we installed
    delete window.matchMedia
    document.body.style.overflow = ''
  })

  it('plays once, then leaves on its own inside two seconds', () => {
    render(<OpeningSequence />)
    expect(screen.getByTestId('opening-sequence')).toBeInTheDocument()
    expect(OPENING_DURATION_MS).toBeLessThan(2000)

    act(() => {
      vi.advanceTimersByTime(OPENING_DURATION_MS)
    })
    expect(screen.queryByTestId('opening-sequence')).not.toBeInTheDocument()
  })

  it('can be skipped, and restores page scrolling', () => {
    render(<OpeningSequence />)

    expect(document.body.style.overflow).toBe('hidden')
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /skip/i }))
    })

    expect(screen.queryByTestId('opening-sequence')).not.toBeInTheDocument()
    expect(document.body.style.overflow).toBe('')
  })

  it('never plays twice in the same session', () => {
    const first = render(<OpeningSequence />)
    expect(screen.getByTestId('opening-sequence')).toBeInTheDocument()
    first.unmount()

    render(<OpeningSequence />)
    expect(screen.queryByTestId('opening-sequence')).not.toBeInTheDocument()
    expect(window.sessionStorage.getItem('boardingedu-one:opening-shown:v1')).toBe('1')
  })

  it('does not play at all when the visitor asked for reduced motion', () => {
    stubMatchMedia(true)
    render(<OpeningSequence />)
    expect(screen.queryByTestId('opening-sequence')).not.toBeInTheDocument()
  })

  it('says the data is fictional while it is on screen', () => {
    render(<OpeningSequence />)
    expect(screen.getByText(/fictional sample data/i)).toBeInTheDocument()
  })
})
