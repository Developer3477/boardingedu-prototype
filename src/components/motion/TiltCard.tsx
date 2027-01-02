import { motion, useMotionValue, useSpring } from 'motion/react'
import { useRef, type PointerEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { usePrefersReducedMotion } from '@/lib/usePrefersReducedMotion'
import { FINE_POINTER_QUERY, useMediaQuery } from '@/lib/useMediaQuery'

/**
 * Faux-3D hover: the card tilts a few degrees toward the pointer and a soft light
 * follows it across the surface.
 *
 * Both effects are transforms and one CSS custom property — no layout, no
 * repaint of the card's contents. The spotlight is a gradient whose centre is
 * moved by `--spot-x` / `--spot-y`, which is cheaper than moving a blurred
 * element around and does not cost a compositing layer per card.
 *
 * The tilt is capped at 6°, which keeps text on the card crisp and legible; the
 * wrapper never changes the card's box, so the link inside stays exactly where it
 * was and stays fully clickable. Fine pointers only, and never with reduced
 * motion — in that case the children are returned untouched, with no wrapper.
 */
export function TiltCard({
  children,
  className,
  maxTilt = 6,
  spotlight = true,
}: {
  children: ReactNode
  className?: string
  maxTilt?: number
  spotlight?: boolean
}) {
  const reduceMotion = usePrefersReducedMotion()
  const finePointer = useMediaQuery(FINE_POINTER_QUERY)
  const ref = useRef<HTMLDivElement>(null)

  const rawRotateX = useMotionValue(0)
  const rawRotateY = useMotionValue(0)
  const rotateX = useSpring(rawRotateX, {
    stiffness: 220,
    damping: 24,
    mass: 0.5,
  })
  const rotateY = useSpring(rawRotateY, {
    stiffness: 220,
    damping: 24,
    mass: 0.5,
  })
  // A little scale sells the lift without moving neighbouring cards.
  const scale = useSpring(useMotionValue(1), { stiffness: 220, damping: 26 })

  const enabled = finePointer && !reduceMotion

  function handleMove(event: PointerEvent<HTMLDivElement>) {
    const element = ref.current
    if (!enabled || !element) return
    const rect = element.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width
    const py = (event.clientY - rect.top) / rect.height
    rawRotateY.set((px - 0.5) * maxTilt * 2)
    rawRotateX.set((0.5 - py) * maxTilt * 2)
    element.style.setProperty('--spot-x', `${px * 100}%`)
    element.style.setProperty('--spot-y', `${py * 100}%`)
  }

  function reset() {
    rawRotateX.set(0)
    rawRotateY.set(0)
  }

  if (!enabled) return <div className={className}>{children}</div>

  return (
    <motion.div
      ref={ref}
      onPointerMove={handleMove}
      onPointerEnter={() => scale.set(1.012)}
      onPointerLeave={() => {
        reset()
        scale.set(1)
      }}
      onBlur={reset}
      style={{
        rotateX,
        rotateY,
        scale,
        transformPerspective: 900,
      }}
      className={cn(
        'relative [transform-style:preserve-3d]',
        spotlight && 'tilt-spotlight',
        className,
      )}
    >
      {children}
    </motion.div>
  )
}
