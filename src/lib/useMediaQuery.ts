import { useEffect, useState } from 'react'

/**
 * A media query, answered synchronously on the first render.
 *
 * It returns `false` when there is no `matchMedia` — during the prerender, in a
 * test DOM, in a very old browser. That default matters: every caller uses it to
 * decide between an animated layout and the plain one, so "no answer" has to mean
 * "render the layout that needs nothing".
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia(query).matches
  })

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const list = window.matchMedia(query)
    const update = () => setMatches(list.matches)
    update()
    list.addEventListener('change', update)
    return () => list.removeEventListener('change', update)
  }, [query])

  return matches
}

/** Wide enough for the pinned horizontal story. Below this, the story is a list. */
export const WIDE_QUERY = '(min-width: 1024px)'

/** True for a mouse or trackpad; false for a finger, which has no hover to read. */
export const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)'
