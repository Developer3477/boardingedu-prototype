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

/**
 * Share links. A compare link is the list of slugs and nothing else, so it can
 * be pasted into a message and still work after a refresh: the page seeds the
 * compare bar from `?schools=a,b,c`.
 */
export const COMPARE_QUERY_KEY = 'schools'

export function buildCompareShareUrl(slugs: readonly string[], origin = ''): string {
  const search = slugs.length ? `?${COMPARE_QUERY_KEY}=${encodeURIComponent(slugs.join(','))}` : ''
  if (typeof window === 'undefined') return `${origin}${search}`

  const base = origin || window.location.origin
  const { pathname, hash } = window.location
  // Under the hash router the route lives after the '#', so the query has to go
  // there too; under a path router it belongs in the real query string.
  if (hash.startsWith('#/')) {
    return `${base}${pathname}${hash.split('?')[0]}${search}`
  }
  return `${base}${pathname}${search}`
}

/**
 * Defensive parse of a shared link: unknown slugs are dropped (a school could
 * be renamed between the link being written and being opened), duplicates are
 * removed, and the three-school cap is applied.
 */
export function parseSharedCompare(
  raw: string | null | undefined,
  knownSlugs: readonly string[],
): string[] {
  if (!raw) return []
  const wanted = raw
    .split(',')
    .map((slug) => slug.trim())
    .filter(Boolean)
  const known = new Set(knownSlugs)
  return [...new Set(wanted)].filter((slug) => known.has(slug)).slice(0, MAX_COMPARE)
}
