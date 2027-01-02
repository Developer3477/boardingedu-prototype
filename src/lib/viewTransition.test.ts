// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import {
  isPlainLeftClick,
  plateTransitionName,
  supportsViewTransitions,
  withViewTransition,
} from '@/lib/viewTransition'

const baseClick = {
  button: 0,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  defaultPrevented: false,
}

describe('isPlainLeftClick', () => {
  it('accepts a plain left click', () => {
    expect(isPlainLeftClick(baseClick)).toBe(true)
  })

  it('leaves modified clicks to the browser', () => {
    expect(isPlainLeftClick({ ...baseClick, metaKey: true })).toBe(false)
    expect(isPlainLeftClick({ ...baseClick, ctrlKey: true })).toBe(false)
    expect(isPlainLeftClick({ ...baseClick, shiftKey: true })).toBe(false)
    expect(isPlainLeftClick({ ...baseClick, altKey: true })).toBe(false)
    expect(isPlainLeftClick({ ...baseClick, button: 1 })).toBe(false)
  })

  it('does not double-handle an already handled click', () => {
    expect(isPlainLeftClick({ ...baseClick, defaultPrevented: true })).toBe(false)
  })
})

describe('withViewTransition', () => {
  it('runs the navigation even when the browser has no API (this test DOM)', () => {
    const run = vi.fn()
    expect(supportsViewTransitions()).toBe(false)
    withViewTransition(run)
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('uses the API when it exists', () => {
    const run = vi.fn()
    const startViewTransition = vi.fn((update: () => void) => {
      update()
      return { finished: Promise.resolve() }
    })
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      value: startViewTransition,
    })

    withViewTransition(run)
    expect(startViewTransition).toHaveBeenCalledTimes(1)
    expect(run).toHaveBeenCalledTimes(1)

    // @ts-expect-error cleaning up the stub we just added
    delete document.startViewTransition
  })

  it('never animates for someone who asked for reduced motion', () => {
    const run = vi.fn()
    const startViewTransition = vi.fn()
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      value: startViewTransition,
    })

    withViewTransition(run, { reduceMotion: true })
    expect(startViewTransition).not.toHaveBeenCalled()
    expect(run).toHaveBeenCalledTimes(1)

    // @ts-expect-error cleaning up the stub we just added
    delete document.startViewTransition
  })

  it('still navigates when the API throws', () => {
    const run = vi.fn()
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      value: () => {
        throw new Error('not today')
      },
    })

    withViewTransition(run)
    expect(run).toHaveBeenCalledTimes(1)

    // @ts-expect-error cleaning up the stub we just added
    delete document.startViewTransition
  })
})

describe('plateTransitionName', () => {
  it('is unique per school, so two cards cannot collide', () => {
    expect(plateTransitionName('a')).not.toBe(plateTransitionName('b'))
    expect(plateTransitionName('a')).toBe('plate-a')
  })
})
