// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CountUp } from '@/components/motion/CountUp'

/**
 * The one motion component whose output is a *number*, so it gets the strictest
 * test: the count must never leave [0, value], and it must land exactly on the
 * value. A statistic that overshoots its own total, or counts up from below
 * zero, is a wrong fact rather than a wrong animation.
 *
 * `performance.now()` is deliberately NOT stubbed. The count is anchored on the
 * first frame timestamp, so the wall clock must not matter; if a future version
 * reaches for `performance.now()` again, these frame stamps (starting at 0 while
 * the wall clock is in the thousands) reproduce the backwards count.
 */
describe('CountUp', () => {
  beforeEach(() => {
    // jsdom has no IntersectionObserver: report "in view" immediately, which is
    // the case these numbers are for.
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(private readonly callback: IntersectionObserverCallback) {}
        observe() {
          this.callback(
            [{ isIntersecting: true } as IntersectionObserverEntry],
            this as unknown as IntersectionObserver,
          )
        }
        disconnect() {}
        unobserve() {}
        takeRecords() {
          return []
        }
      },
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('never leaves the range and finishes on the exact value', () => {
    const frames: Array<(now: number) => void> = []
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback as (now: number) => void)
      return frames.length
    })

    render(<CountUp value={11} />)

    // Drive the animation one frame at a time — 0ms, 450ms, 900ms, then past the
    // end — and record every value that reaches the DOM.
    const seen: number[] = []
    for (const stamp of [0, 450, 900, 1400]) {
      const next = frames.shift()
      if (!next) break
      act(() => next(stamp))
      seen.push(Number((document.body.textContent ?? '').replace(/[^\d-]/g, '')))
    }

    expect(seen.length).toBeGreaterThan(0)
    for (const number of seen) {
      expect(number).toBeGreaterThanOrEqual(0)
      expect(number).toBeLessThanOrEqual(11)
    }
    // The last frame is the fact, not an animation state.
    expect(screen.getByText('11')).toBeInTheDocument()
  })
})
