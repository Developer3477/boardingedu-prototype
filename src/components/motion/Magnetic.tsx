import { motion, useMotionValue, useSpring } from 'motion/react'
import { useRef, type PointerEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { usePrefersReducedMotion } from '@/lib/usePrefersReducedMotion'
import { FINE_POINTER_QUERY, useMediaQuery } from '@/lib/useMediaQuery'

/**
 * Cursor-reactive pull: the child leans toward the pointer by at most `strength`
 * pixels and springs back when it leaves.
 *
 * Kept to single digits on purpose. A button that chases the cursor by 20px stops
 * being a button and becomes a toy — and it moves out from under the click it is
 * asking for. 6–8px reads as "alive" without ever fighting the hit area.
 *
 * Only wired up for a fine pointer with hover, and never with reduced motion: on
 * a phone there is no hover to read, and a touch that lands mid-spring feels
 * broken rather than playful.
 */
export function Magnetic({
  children,
  strength = 7,
  className,
}: {
  children: ReactNode
  strength?: number
  className?: string
}) {
  const reduceMotion = usePrefersReducedMotion()
  const finePointer = useMediaQuery(FINE_POINTER_QUERY)
  const ref = useRef<HTMLSpanElement>(null)

  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const x = useSpring(rawX, { stiffness: 260, damping: 22, mass: 0.4 })
  const y = useSpring(rawY, { stiffness: 260, damping: 22, mass: 0.4 })

  const enabled = finePointer && !reduceMotion

  function handleMove(event: PointerEvent<HTMLSpanElement>) {
    if (!enabled || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const dx = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)
    const dy = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)
    rawX.set(Math.max(-1, Math.min(1, dx)) * strength)
    rawY.set(Math.max(-1, Math.min(1, dy)) * strength)
  }

  function reset() {
    rawX.set(0)
    rawY.set(0)
  }

  return (
    <span
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={reset}
      onBlur={reset}
      className={cn('inline-flex', className)}
    >
      {enabled ? (
        <motion.span style={{ x, y }} className="inline-flex">
          {children}
        </motion.span>
      ) : (
        children
      )}
    </span>
  )
}
