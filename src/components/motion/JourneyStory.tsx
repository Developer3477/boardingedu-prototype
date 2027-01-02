import { motion, useScroll, useSpring } from 'motion/react'
import { useRef } from 'react'
import { HorizontalRail } from '@/components/motion/HorizontalRail'
import { JOURNEY_STEPS } from '@/components/motion/journeySteps'
import { ScrollyProgress, useActiveStep } from '@/components/motion/ScrollyProgress'
import { WalkingJourney } from '@/components/motion/WalkingJourney'
import { useMotionEnabled } from '@/lib/motion'
import { WIDE_QUERY, useMediaQuery } from '@/lib/useMediaQuery'

/**
 * The admission journey.
 *
 * On a wide screen with motion allowed it is a pinned horizontal rail
 * (`HorizontalRail`). Everywhere else — a phone, reduced motion, the prerendered
 * HTML, a browser without `matchMedia` — it is the vertical list below: the same
 * five steps, in the same order, in an `<ol>`, with the gold line filling as the
 * section scrolls past.
 *
 * The choice is made here rather than inside the rail so that the vertical list
 * is the default and the fancy version is the exception. Nothing is hidden behind
 * the animation: the copy is identical in both.
 */
export function JourneyStory() {
  const reduceMotion = !useMotionEnabled()
  const wide = useMediaQuery(WIDE_QUERY)

  if (wide && !reduceMotion) return <HorizontalRail />
  return <VerticalJourney />
}

function VerticalJourney() {
  const reduceMotion = !useMotionEnabled()
  // whileInView needs IntersectionObserver; without it (an old browser, a test
  // DOM) the story renders as a plain list rather than crashing the page.
  const canObserve = typeof window !== 'undefined' && 'IntersectionObserver' in window
  const containerRef = useRef<HTMLOListElement>(null)
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 70%', 'end 70%'],
  })
  const lineScale = useSpring(scrollYProgress, {
    stiffness: 90,
    damping: 26,
    restDelta: 0.001,
  })
  const animated = !reduceMotion && canObserve
  const { active, register } = useActiveStep(JOURNEY_STEPS.length)

  return (
    <>
      {/*
        The phone gets the story's position, not just its content: a sticky
        "Step 3 of 5" marker above the list. It only appears below `lg`, where
        the pinned rail is not in play.
      */}
      <ScrollyProgress count={JOURNEY_STEPS.length} current={active} className="mt-8 lg:hidden" />
      <ol
      ref={containerRef}
      className="relative mt-10 space-y-10 border-l border-sand pl-8 sm:space-y-12 sm:pl-12"
    >
      {/* The travelling line. Decorative, so it is safe to remove entirely. */}
      {animated ? (
        <>
          <motion.span
            aria-hidden="true"
            style={{ scaleY: lineScale }}
            className="absolute -left-px top-0 h-full w-px origin-top bg-gold"
          />
          {/* The figure walks the line as the section scrolls past. */}
          <WalkingJourney progress={scrollYProgress} enabled={animated} />
        </>
      ) : null}

      {JOURNEY_STEPS.map((step, index) => (
        <li key={step.title} ref={register(index)} className="relative">
          <span
            aria-hidden="true"
            className="absolute -left-[calc(2rem+1px)] top-1 flex size-8 items-center justify-center rounded-full border border-sand-deep bg-ivory text-navy sm:-left-[calc(3rem+1px)] sm:size-10"
          >
            <step.icon className="size-4 sm:size-[1.125rem]" />
          </span>

          {!animated ? (
            <div className="pt-1 sm:pt-1.5">
              <p className="eyebrow text-gold-deep">Step {index + 1}</p>
              <h3 className="display-3 mt-2">{step.title}</h3>
              <p className="mt-2 max-w-2xl text-[0.9375rem] leading-relaxed text-muted">
                {step.body}
              </p>
              <p className="mt-3 text-xs uppercase tracking-wide text-gold-deep">{step.note}</p>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="pt-1 sm:pt-1.5"
            >
              <p className="eyebrow text-gold-deep">Step {index + 1}</p>
              <h3 className="display-3 mt-2">{step.title}</h3>
              <p className="mt-2 max-w-2xl text-[0.9375rem] leading-relaxed text-muted">
                {step.body}
              </p>
              <p className="mt-3 text-xs uppercase tracking-wide text-gold-deep">{step.note}</p>
            </motion.div>
          )}
        </li>
      ))}
    </ol>
    </>
  )
}
