/**
 * Motion tokens live in CSS (`src/index.css`, `:root`) so a designer can retune
 * the layer without touching TypeScript, and this module reads them back at
 * runtime so the JS never carries a second, drifting copy of the numbers.
 *
 * Durations are the only thing JS genuinely needs: a WAAPI call or a FLIP pass
 * has to be told milliseconds. Easings stay in CSS strings, passed straight
 * through to `Element.animate()`.
 */

export const DURATION_TOKENS = {
  instant: '--dur-instant',
  fast: '--dur-fast',
  base: '--dur-base',
  slow: '--dur-slow',
  scroll: '--dur-scroll',
} as const

export type DurationToken = keyof typeof DURATION_TOKENS

/** Used when the CSS has not loaded yet, or in a DOM without styles. */
export const FALLBACK_MS: Record<DurationToken, number> = {
  instant: 120,
  fast: 220,
  base: 380,
  slow: 650,
  scroll: 900,
}

export const EASING_TOKENS = {
  outExpo: '--ease-out-expo',
  outQuart: '--ease-out-quart',
  inOutSoft: '--ease-in-out-soft',
  spring: '--ease-spring',
} as const

export type EasingToken = keyof typeof EASING_TOKENS

export const FALLBACK_EASING: Record<EasingToken, string> = {
  outExpo: 'cubic-bezier(0.16, 1, 0.3, 1)',
  outQuart: 'cubic-bezier(0.25, 1, 0.5, 1)',
  inOutSoft: 'cubic-bezier(0.65, 0, 0.35, 1)',
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
}

function readCustomProperty(name: string, root: HTMLElement | null): string {
  if (!root || typeof window === 'undefined' || !window.getComputedStyle) return ''
  return window.getComputedStyle(root).getPropertyValue(name).trim()
}

/** `'380ms'` or `'0.38s'` → `380`. Anything unparseable falls back to the token. */
export function parseDuration(raw: string, fallback: number): number {
  const match = /^([\d.]+)(ms|s)$/i.exec(raw)
  if (!match) return fallback
  const value = Number.parseFloat(match[1] ?? '')
  if (!Number.isFinite(value)) return fallback
  return match[2]?.toLowerCase() === 's' ? Math.round(value * 1000) : Math.round(value)
}

export function readDurationMs(
  token: DurationToken,
  root: HTMLElement | null = typeof document === 'undefined' ? null : document.documentElement,
): number {
  return parseDuration(readCustomProperty(DURATION_TOKENS[token], root), FALLBACK_MS[token])
}

export function readEasing(
  token: EasingToken,
  root: HTMLElement | null = typeof document === 'undefined' ? null : document.documentElement,
): string {
  return readCustomProperty(EASING_TOKENS[token], root) || FALLBACK_EASING[token]
}
