// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { MOTION_ATTRIBUTE, initMotion, motionAllowed } from '@/lib/motion'

describe('the motion flag', () => {
  it('is on unless the build says otherwise', () => {
    // No VITE_MOTION is set in the test environment, which is the shipping case.
    expect(motionAllowed()).toBe(true)
  })

  it('writes its answer onto the document element so CSS can gate on it', () => {
    const root = document.createElement('html')
    expect(initMotion(root)).toBe('on')
    expect(root.getAttribute(MOTION_ATTRIBUTE)).toBe('on')
  })

  it('survives a document with no root element', () => {
    expect(initMotion(null)).toBe('on')
  })
})
