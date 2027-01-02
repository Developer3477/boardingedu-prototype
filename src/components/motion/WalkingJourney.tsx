import { motion, useTransform, type MotionValue } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

/**
 * The walking journey: a figure that walks down the timeline as the story
 * scrolls.
 *
 * This is scroll-linked, not keyframed — the walker's position *is* the scroll
 * progress, so it can never drift out of step with the paragraphs beside it, and
 * scrolling back up walks it back. The only looping animation is the two legs,
 * which costs two transforms.
 *
 * It is decoration: `aria-hidden`, and absent entirely when motion is off or the
 * list is too short to measure. Nothing about the story depends on the figure
 * arriving anywhere.
 */
export function WalkingJourney({
  progress,
  enabled,
  size = 40,
}: {
  progress: MotionValue<number>
  enabled: boolean
  size?: number
}) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const [travel, setTravel] = useState(0)

  useEffect(() => {
    const host = hostRef.current
    if (!host || !enabled) return

    const measure = () => setTravel(Math.max(0, host.clientHeight - size))
    measure()

    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(host)
    return () => observer.disconnect()
  }, [enabled, size])

  const y = useTransform(progress, (value) => `${Math.min(1, Math.max(0, value)) * travel}px`)

  if (!enabled) return null

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 -left-px w-px"
      data-testid="walking-journey"
    >
      <motion.div
        style={{ y }}
        className="absolute -left-[1.125rem] top-0"
        // The figure faces the line it is walking down.
        initial={false}
      >
        <svg width={size * 0.85} height={size} viewBox="0 0 34 40" fill="none" className="text-navy">
          <circle cx="17" cy="7" r="4.4" stroke="currentColor" strokeWidth="2" />
          <path d="M17 12 V23" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <g className="walker-leg walker-leg-a">
            <path d="M17 23 L12 33" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </g>
          <g className="walker-leg walker-leg-b">
            <path d="M17 23 L22 33" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </g>
          <g className="walker-arm">
            <path d="M17 16 L23 21" stroke="var(--color-gold)" strokeWidth="2" strokeLinecap="round" />
          </g>
        </svg>
      </motion.div>
    </div>
  )
}
