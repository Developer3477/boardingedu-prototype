// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import {
  FALLBACK_EASING,
  FALLBACK_MS,
  parseDuration,
  readDurationMs,
  readEasing,
} from '@/lib/motion/tokens'

describe('parseDuration', () => {
  it('reads milliseconds and seconds', () => {
    expect(parseDuration('380ms', 1)).toBe(380)
    expect(parseDuration('0.38s', 1)).toBe(380)
    expect(parseDuration('1200ms', 1)).toBe(1200)
  })

  it('falls back on anything it cannot parse', () => {
    expect(parseDuration('', 42)).toBe(42)
    expect(parseDuration('fast', 42)).toBe(42)
    expect(parseDuration('12px', 42)).toBe(42)
  })
})

describe('reading tokens from CSS', () => {
  it('uses the CSS value when the stylesheet is present', () => {
    const root = document.createElement('div')
    root.style.setProperty('--dur-base', '410ms')
    document.body.append(root)

    expect(readDurationMs('base', root)).toBe(410)

    root.remove()
  })

  it('falls back to the documented numbers when CSS is absent', () => {
    expect(readDurationMs('base', null)).toBe(FALLBACK_MS.base)
    expect(readEasing('outExpo', null)).toBe(FALLBACK_EASING.outExpo)
  })
})
