import { motion } from 'motion/react'
import { cn } from '@/lib/utils'
import { usePrefersReducedMotion } from '@/lib/usePrefersReducedMotion'

type Tone = 'gold' | 'forest' | 'sand'

const STROKE: Record<Tone, string> = {
  gold: 'var(--color-gold)',
  forest: 'var(--color-forest)',
  sand: 'var(--color-sand-deep)',
}

/**
 * A line that draws itself once, the first time it scrolls into view.
 *
 * Motion's `pathLength` is animated rather than `stroke-dasharray` because it is
 * normalised: the same component draws a 12px hairline and a 700px path at the
 * same speed without anybody measuring either.
 *
 * Decorative by construction — the SVG is `aria-hidden` and every section that
 * uses one already has a border or a heading, so nothing is lost if the drawing
 * never runs. Reduced motion renders the finished path with no animation.
 */
export function SelfDraw({
  d,
  viewBox,
  className,
  duration = 1.1,
  strokeWidth = 1.5,
  tone = 'gold',
  delay = 0,
}: {
  d: string
  viewBox: string
  className?: string
  duration?: number
  strokeWidth?: number
  tone?: Tone
  delay?: number
}) {
  const reduceMotion = usePrefersReducedMotion()
  // `whileInView` is built on IntersectionObserver. Without it — a test DOM, an
  // old browser — Motion throws inside the SVG visual element, so the path is
  // drawn complete instead of animated. Same guard as `Reveal` and `JourneyStory`.
  const canObserve = typeof window !== 'undefined' && 'IntersectionObserver' in window

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={viewBox}
      fill="none"
      preserveAspectRatio="none"
      className={cn('w-full', className)}
    >
      {reduceMotion || !canObserve ? (
        <path d={d} stroke={STROKE[tone]} strokeWidth={strokeWidth} strokeLinecap="round" />
      ) : (
        <motion.path
          d={d}
          stroke={STROKE[tone]}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0.15 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={{ once: true, margin: '-10% 0px' }}
          transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
        />
      )}
    </svg>
  )
}
