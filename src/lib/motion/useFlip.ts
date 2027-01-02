import { useLayoutEffect, useRef } from 'react'
import { useMotionEnabled } from '@/lib/motion'
import { readDurationMs, readEasing } from '@/lib/motion/tokens'

/**
 * FLIP for a filtered list.
 *
 * Filters live in the URL and change the DOM wholesale, so a plain re-render
 * makes the result grid teleport: cards vanish, cards appear, nothing connects
 * the before to the after. FLIP fixes that without touching the data flow:
 *
 *   1. First  — remember where every card sits, keyed by slug.
 *   2. Last   — after React commits, measure again.
 *   3. Invert — translate each surviving card back to where it was.
 *   4. Play   — animate that transform to zero.
 *
 * Only `transform` is animated, so this stays on the compositor; no card is
 * resized or reflowed, and the final layout is exactly what it would have been
 * with no animation at all.
 *
 * Cards that leave the list are simply gone. Animating a removal means keeping a
 * dead node in the DOM, which would break the result count and the accessible
 * list — not worth it for 200ms of prettiness.
 *
 * `keys` is the list identity, in order. Attach the returned ref to the element
 * that contains the children, and put `data-flip-key={slug}` on each child.
 */
export function useFlipGrid(keys: readonly string[]) {
  const containerRef = useRef<HTMLElement | null>(null)
  const previous = useRef<Map<string, DOMRect>>(new Map())
  const enabled = useMotionEnabled()
  const keySignature = keys.join('|')

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return

    const nodes = new Map<string, HTMLElement>()
    for (const node of container.querySelectorAll<HTMLElement>('[data-flip-key]')) {
      const key = node.dataset.flipKey
      if (key) nodes.set(key, node)
    }

    const measured = new Map<string, DOMRect>()
    for (const [key, node] of nodes) measured.set(key, node.getBoundingClientRect())

    const first = previous.current
    previous.current = measured

    // Nothing to interpolate on the very first paint, and with the kill switch
    // or reduced motion on, the final state is all we render.
    if (first.size === 0 || !enabled) return

    const duration = readDurationMs('base')
    const easing = readEasing('outExpo')

    for (const [key, node] of nodes) {
      const before = first.get(key)
      const after = measured.get(key)
      if (!before || !after) continue // arriving card: new content, no history

      const deltaX = before.left - after.left
      const deltaY = before.top - after.top
      if (Math.abs(deltaX) < 1 && Math.abs(deltaY) < 1) continue

      node.animate(
        [{ transform: `translate(${deltaX}px, ${deltaY}px)` }, { transform: 'translate(0, 0)' }],
        { duration, easing },
      )
    }
    // `keySignature` is the dependency that matters: it changes exactly when the
    // visible list changes. `enabled` is read fresh on every pass.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keySignature, enabled])

  return containerRef
}
