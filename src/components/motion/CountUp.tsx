import { useEffect, useRef, useState } from 'react'
import { useMotionEnabled } from '@/lib/motion'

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
  const reduceMotion = !useMotionEnabled()
  const ref = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(value)
  const started = useRef(false)

  useEffect(() => {
    // This effect exists to set the displayed number: to its final value when
    // motion is off, and to zero before the count begins. Both are deliberate
    // one-shot writes inside an effect, which is what the rule guards against in
    // general and what this component is for in particular.
    /* eslint-disable react-hooks/set-state-in-effect */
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
      // The clock starts on the first *frame*, not on `performance.now()` here.
      // Those are not the same instant: on a throttled tab the first frame's
      // timestamp can be earlier than the call that scheduled it, which made
      // progress negative and the count run backwards — the deployed home page
      // showed -44 where the truth was 11. Anchoring on the frame timestamp
      // removes the skew instead of clamping the symptom.
      let start: number | null = null
      const tick = (now: number) => {
        if (start === null) start = now
        const progress = Math.min(1, (now - start) / durationMs)
        // easeOutCubic: fast enough to feel responsive, slow enough to read.
        const eased = 1 - Math.pow(1 - progress, 3)
        // Belt and braces: a number outside its own range is a wrong fact.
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
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [durationMs, reduceMotion, value])

  return (
    <span ref={ref} className={className}>
      {prefix}
      {new Intl.NumberFormat('en-IN').format(shown)}
      {suffix}
    </span>
  )
}
