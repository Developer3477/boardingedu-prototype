/**
 * Light, dark, or whatever the operating system says.
 *
 * Three rules, and they are the whole design:
 *
 * 1. **The choice is stored, the system is the default.** A visitor who never
 *    touches the switch gets their OS preference and follows it live.
 * 2. **The attribute lands before the first paint.** `index.html` carries a
 *    small inline script that reads the same storage key, because a React
 *    effect runs after paint and a flash of the wrong theme is worse than no
 *    theme at all.
 * 3. **Nothing is only a colour.** Every surface that changes has a border or a
 *    shadow that also changes, so the dark theme is not the light theme with the
 *    lights off.
 */

export type ThemeChoice = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

export const THEME_KEY = 'boardingedu-theme:v1'
export const THEME_ATTRIBUTE = 'data-theme'

const DARK_QUERY = '(prefers-color-scheme: dark)'

export function readStoredTheme(storage: Pick<Storage, 'getItem'> | null = safeStorage()): ThemeChoice {
  try {
    const value = storage?.getItem(THEME_KEY)
    return value === 'light' || value === 'dark' || value === 'system' ? value : 'system'
  } catch {
    return 'system'
  }
}

export function systemPrefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia(DARK_QUERY).matches
}

export function resolveTheme(choice: ThemeChoice, prefersDark = systemPrefersDark()): ResolvedTheme {
  if (choice === 'system') return prefersDark ? 'dark' : 'light'
  return choice
}

/** Writes the resolved theme onto `<html>`. Returns what was applied. */
export function applyTheme(choice: ThemeChoice, root?: HTMLElement | null): ResolvedTheme {
  const doc = typeof document === 'undefined' ? null : document
  const target = root ?? doc?.documentElement ?? null
  const resolved = resolveTheme(choice)
  if (target) {
    target.setAttribute(THEME_ATTRIBUTE, resolved)
    // `color-scheme` is what makes scrollbars, form controls and the address
    // bar follow the theme; without it a dark page gets a white scrollbar.
    target.style.colorScheme = resolved
  }
  return resolved
}

export function storeTheme(choice: ThemeChoice, storage: Pick<Storage, 'setItem'> | null = safeStorage()) {
  try {
    storage?.setItem(THEME_KEY, choice)
  } catch {
    // Private mode, a full quota, a blocked storage partition: the theme still
    // applies for this page view, it just will not be remembered.
  }
}

function safeStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}
