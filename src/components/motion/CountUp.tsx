import { useEffect, useRef, useState } from 'react'
import { usePrefersReducedMotion } from '@/lib/usePrefersReducedMotion'

/**
 * A number that counts up once, when it first scrolls into view.
 *
 * The final value is what the element contains on the server-rendered page and
 * what it contains for a reduced-motion visitor, so the number is never a lie
 * waiting on an animation: the count is the decoration, not the content.
 *
 * `Intl.NumberFormat` does the formatting so a fee range or a four-digit count
 * reads the same here as it does everywhere else in the app.
 */
export function CountUp({
  value,
  durationMs = 900,
  prefix = '',
  suffix = '',
  className,
}: {
  value: number
  durationMs?: number
  prefix?: string
  suffix?: string
  className?: string
}) {
  const reduceMotion = usePrefersReducedMotion()
  const ref = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(value)
  const started = useRef(false)

  useEffect(() => {
    if (reduceMotion || value === 0) {
      setShown(value)
      return
    }

    const element = ref.current
    if (!element || typeof IntersectionObserver === 'undefined') {
      setShown(value)
      return
    }

    let frame = 0
    const run = () => {
      const start = performance.now()
      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / durationMs)
        // easeOutCubic: fast enough to feel responsive, slow enough to read.
        const eased = 1 - Math.pow(1 - progress, 3)
        // Clamped on both ends: a throttled tab can hand back a timestamp before
        // `start`, and a count that runs past its own total is a wrong number.
        setShown(Math.min(value, Math.max(0, Math.round(value * eased))))
        if (progress < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !started.current) {
            started.current = true
            setShown(0)
            run()
            observer.disconnect()
          }
        }
      },
      { threshold: 0.4 },
    )
    observer.observe(element)

    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [durationMs, reduceMotion, value])

  return (
    <span ref={ref} className={className}>
      {prefix}
      {new Intl.NumberFormat('en-IN').format(shown)}
      {suffix}
    </span>
  )
}
