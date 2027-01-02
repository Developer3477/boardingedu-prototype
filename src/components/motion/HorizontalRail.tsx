import { motion, useScroll, useSpring, useTransform } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { JOURNEY_STEPS } from '@/components/motion/journeySteps'

/**
 * Scrollytelling, the pinned kind: a tall spacer gives the section room, a
 * sticky viewport holds the rail still, and the horizontal position of the rail
 * is driven by vertical scroll.
 *
 * Three decisions worth naming:
 *
 *  * **It is still a list.** Same `<ol>`, same `<li>`, same order, and no links
 *    inside — so a keyboard user tabbing through the page is never dragged
 *    sideways, and a screen reader gets five steps in the order they are written.
 *    The pinned height is pure empty space; there is nothing in it to focus.
 *  * **The travel is measured, not guessed.** The distance depends on how wide
 *    the track actually is, so a longer step (or a translation into another
 *    language) still lands on its last card instead of stopping halfway.
 *  * **It only exists on a wide screen.** This component is mounted only when
 *    the viewport is ≥1024px and motion is allowed; otherwise `JourneyStory`
 *    renders the vertical list, which needs no JavaScript at all.
 */
export function HorizontalRail() {
  const outerRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLOListElement>(null)
  const [distance, setDistance] = useState(0)

  const { scrollYProgress } = useScroll({
    target: outerRef,
    offset: ['start start', 'end end'],
  })

  const rawX = useTransform(scrollYProgress, [0, 1], [0, -distance])
  const x = useSpring(rawX, { stiffness: 90, damping: 26, restDelta: 0.4 })
  const progressScale = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
  })

  useEffect(() => {
    const track = trackRef.current
    if (!track) return

    const measure = () => {
      const parent = track.parentElement
      if (!parent) return
      setDistance(Math.max(0, track.scrollWidth - parent.clientWidth))
    }

    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  return (
    <div
      ref={outerRef}
      className="relative mt-10 hidden lg:block"
      style={{ height: `calc(100vh + ${JOURNEY_STEPS.length * 45}vh)` }}
    >
      <div className="sticky top-[var(--header-h)] flex h-[calc(100dvh-var(--header-h))] flex-col justify-center overflow-hidden">
        <motion.ol
          ref={trackRef}
          style={{ x }}
          className="flex items-stretch gap-6 pl-[max(2rem,calc((100vw-1220px)/2))] will-change-transform"
        >
          {JOURNEY_STEPS.map((step, index) => (
            <li
              key={step.title}
              className="group w-[24rem] shrink-0 border border-sand bg-white p-7 transition-colors duration-300 hover:border-navy"
            >
              <div className="flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-full border border-sand-deep bg-ivory text-navy transition-colors duration-300 group-hover:border-gold group-hover:text-forest">
                  <step.icon className="size-[1.125rem]" aria-hidden="true" />
                </span>
                <span className="font-heading text-[0.6875rem] font-bold uppercase tracking-[0.16em] text-gold-deep">
                  Step {index + 1} / {JOURNEY_STEPS.length}
                </span>
              </div>
              <h3 className="display-3 mt-6">{step.title}</h3>
              <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">{step.body}</p>
              <p className="mt-5 border-t border-sand pt-4 text-xs uppercase tracking-wide text-gold-deep">
                {step.note}
              </p>
            </li>
          ))}
          {/* The rail's own end card, so the last step does not stop dead. */}
          <li aria-hidden="true" className="flex w-[14rem] shrink-0 items-center">
            <span className="h-px w-full bg-sand-deep" />
          </li>
        </motion.ol>

        <div className="flex items-center gap-4 px-[max(2rem,calc((100vw-1220px)/2))] pt-10">
          <div className="h-px w-40 bg-sand-deep">
            <motion.div style={{ scaleX: progressScale }} className="h-px origin-left bg-gold" />
          </div>
          <p className="text-xs uppercase tracking-wide text-muted">Scroll to walk the journey</p>
        </div>
      </div>
    </div>
  )
}
