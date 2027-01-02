import { usePrefersReducedMotion } from '@/lib/usePrefersReducedMotion'

/**
 * One boolean gates the entire motion layer (§8 of the brief).
 *
 * `VITE_MOTION=off` builds the site with no motion at all — no entrances, no
 * FLIP, no parallax, no cookie-cutter CSS keyframes — so the layer can be
 * reverted by changing an environment variable and rebuilding, without touching
 * a component. `initMotion()` mirrors the answer onto `<html data-motion>` so
 * CSS can opt in under exactly the same condition as the JS.
 */

export const MOTION_ATTRIBUTE = 'data-motion'

export type MotionState = 'on' | 'off'

/** The build-time flag. Anything other than `'off'` leaves motion on. */
export function motionAllowed(): boolean {
  const flag = (import.meta.env.VITE_MOTION as string | undefined)?.trim().toLowerCase()
  return flag !== 'off' && flag !== 'false' && flag !== '0'
}

/**
 * Called once, from `main.tsx`, after the first render. Content is already in
 * the DOM by then, so nothing waits on this: it decides only whether the
 * decoration may move.
 */
export function initMotion(root: HTMLElement | null = typeof document === 'undefined' ? null : document.documentElement): MotionState {
  const state: MotionState = motionAllowed() ? 'on' : 'off'
  if (root) root.setAttribute(MOTION_ATTRIBUTE, state)
  return state
}

/** True when motion should run: the flag is on and the user has not asked for less. */
export function useMotionEnabled(): boolean {
  const reduceMotion = usePrefersReducedMotion()
  return motionAllowed() && !reduceMotion
}
