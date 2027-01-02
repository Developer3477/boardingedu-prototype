import { useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'

/**
 * Reduced-motion, as the browser reports it. `useReducedMotion` from Motion is
 * used elsewhere; this hook exists because the opening sequence needs the answer
 * synchronously on the very first render, before any animation is mounted.
 */
export function usePrefersReducedMotion(): boolean {
  const motionSaysReduce = useReducedMotion()
  const [reduce, setReduce] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduce(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return Boolean(reduce || motionSaysReduce)
}
