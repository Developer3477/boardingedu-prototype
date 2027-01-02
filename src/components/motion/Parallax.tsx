import { motion, useScroll, useSpring, useTransform } from 'motion/react'
import { useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { usePrefersReducedMotion } from '@/lib/usePrefersReducedMotion'

/**
 * Scroll-linked parallax: the child drifts against the page by `distance` pixels
 * over the time the wrapper crosses the viewport.
 *
 * The range is deliberately small. Parallax reads as depth at 30–50px and starts
 * to read as "the page is broken" past about 80, so `distance` is capped here
 * rather than left to each caller. The spring smooths wheel steps without
 * lagging behind a fast scroll.
 *
 * Transform only, so it stays on the compositor and never triggers layout.
 * Reduced motion renders the child exactly where it would have sat anyway.
 */
export function Parallax({
  children,
  distance = 36,
  className,
}: {
  children: ReactNode
  distance?: number
  className?: string
}) {
  const reduceMotion = usePrefersReducedMotion()
  const ref = useRef<HTMLDivElement>(null)

  const clamped = Math.max(-80, Math.min(80, distance))
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], [clamped, -clamped])
  const smooth = useSpring(y, { stiffness: 110, damping: 30, mass: 0.4 })

  return (
    <div ref={ref} className={className}>
      {reduceMotion ? (
        children
      ) : (
        <motion.div style={{ y: smooth, willChange: 'transform' }}>{children}</motion.div>
      )}
    </div>
  )
}

/**
 * The same idea applied to a decorative layer behind content, which is allowed a
 * larger range because nothing has to be read on top of it.
 */
export function ParallaxDecor({
  children,
  distance = 70,
  className,
}: {
  children: ReactNode
  distance?: number
  className?: string
}) {
  const reduceMotion = usePrefersReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], [distance, -distance])
  const smooth = useSpring(y, { stiffness: 90, damping: 28, mass: 0.5 })

  return (
    <div ref={ref} aria-hidden="true" className={cn('pointer-events-none', className)}>
      {reduceMotion ? (
        children
      ) : (
        <motion.div style={{ y: smooth, willChange: 'transform' }}>{children}</motion.div>
      )}
    </div>
  )
}
