import { motion, useScroll, useSpring } from 'motion/react'
import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { usePrefersReducedMotion } from '@/lib/usePrefersReducedMotion'

/**
 * Page transitions, kept to the one thing that cannot annoy anybody: the new
 * page fades up 10px over ~380ms while the old one is already gone.
 *
 * No exit animation, deliberately. Holding a page on screen so it can animate
 * away would mean delaying the thing the visitor asked for; the router swaps the
 * content immediately and this only softens the arrival.
 *
 * Keyed on `pathname` alone, so changing a filter (`/schools?board=IB`) does not
 * re-run it — the list should update in place, not blink.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const reduceMotion = usePrefersReducedMotion()

  if (reduceMotion) return <>{children}</>

  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

/**
 * Reading progress: a 2px gold line across the top of the window. It is
 * `aria-hidden` — a screen reader already has the document length — and it is
 * removed entirely under reduced motion rather than animated at zero duration.
 */
export function ScrollProgress() {
  const reduceMotion = usePrefersReducedMotion()
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 30,
    restDelta: 0.001,
  })

  if (reduceMotion) return null

  return (
    <motion.div
      aria-hidden="true"
      data-testid="scroll-progress"
      style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-gold"
    />
  )
}
