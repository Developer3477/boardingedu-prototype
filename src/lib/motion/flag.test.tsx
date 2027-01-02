// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Reveal } from '@/components/Reveal'
import { motionAllowed } from '@/lib/motion'

/**
 * §8 of the motion brief: one boolean gates the whole layer, so the site can go
 * back to its current behaviour instantly. These are the two halves of that
 * promise — the flag itself, and a component proving it stops adding motion.
 */
describe('VITE_MOTION', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('is on by default', () => {
    expect(motionAllowed()).toBe(true)
  })

  it('is off for the values someone would actually write', () => {
    for (const value of ['off', 'OFF', 'false', '0', ' off ']) {
      vi.stubEnv('VITE_MOTION', value)
      expect(motionAllowed()).toBe(false)
    }
  })

  it('leaves an unrecognised value meaning on', () => {
    vi.stubEnv('VITE_MOTION', 'yes')
    expect(motionAllowed()).toBe(true)
  })

  it('stops Reveal from wrapping content in a motion element', () => {
    vi.stubEnv('VITE_MOTION', 'off')
    const { container } = render(
      <Reveal>
        <p>Fee bands</p>
      </Reveal>,
    )

    // Plain markup, no framer-motion style attribute: content renders as it does
    // today with no animation layer at all.
    const first = container.firstElementChild as HTMLElement
    expect(first.tagName).toBe('DIV')
    expect(first.getAttribute('style')).toBeNull()
    expect(container.textContent).toBe('Fee bands')
  })
})
