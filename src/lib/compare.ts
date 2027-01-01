/**
 * Compare-list logic. Pure functions here; localStorage lives in useCompare.
 * Maximum of three schools keeps the comparison readable on a phone.
 */
export const MAX_COMPARE = 3

export const COMPARE_STORAGE_KEY = 'boardingedu-one:compare:v1'

export interface ToggleResult {
  list: string[]
  /** Set when the change was refused, so the UI can explain why. */
  rejected: 'full' | 'duplicate' | null
}

export function toggleCompare(list: readonly string[], slug: string): ToggleResult {
  if (list.includes(slug)) {
    return { list: list.filter((item) => item !== slug), rejected: null }
  }
  if (list.length >= MAX_COMPARE) {
    return { list: [...list], rejected: 'full' }
  }
  return { list: [...list, slug], rejected: null }
}

export function removeFromCompare(list: readonly string[], slug: string): string[] {
  return list.filter((item) => item !== slug)
}

export function canAddToCompare(list: readonly string[], slug: string): boolean {
  return list.includes(slug) || list.length < MAX_COMPARE
}

/** Defensive parse: anything unexpected in storage becomes an empty list. */
export function parseStoredCompare(raw: string | null): string[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const slugs = parsed.filter((item): item is string => typeof item === 'string')
    return [...new Set(slugs)].slice(0, MAX_COMPARE)
  } catch {
    return []
  }
}
