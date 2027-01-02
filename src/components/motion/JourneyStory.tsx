import { motion, useScroll, useSpring } from 'motion/react'
import { ClipboardCheck, Compass, ListChecks, Send, Sparkles } from 'lucide-react'
import { useRef } from 'react'
import { usePrefersReducedMotion } from '@/lib/usePrefersReducedMotion'

/**
 * The admission journey, read as you scroll: one gold line fills from the top as
 * the section passes the viewport, and each step arrives as it comes into view.
 *
 * The story is also a plain ordered list. Nothing is hidden behind the
 * animation, so a screen reader, a reduced-motion visitor and a browser without
 * JavaScript all get the same five steps in the same order.
 */
const STEPS = [
  {
    icon: Compass,
    title: 'Search on things you can check',
    body: 'Board, boarding type, gender, grades offered, annual fee band and scholarships. The filters live in the URL, so the list you are looking at is the list you can send someone.',
    note: 'Fictional demo schools only',
  },
  {
    icon: ListChecks,
    title: 'Put three side by side',
    body: 'Comparison shows the facts that decide a boarding choice — fees, boards, class size, languages, distance from an airport — and nothing invented alongside them.',
    note: 'No ratings, no sponsored placement',
  },
  {
    icon: Sparkles,
    title: 'Score it against your own answers',
    body: 'Answer five questions and every school is scored on the same rules. Each result lists the facts that earned it points and the ones that cost it, so you can disagree with the arithmetic.',
    note: 'The answers stay in the link, not an account',
  },
  {
    icon: Send,
    title: 'Send one enquiry',
    body: 'No account needed. The enquiry is saved to Postgres with a status trail, and only the school, the referring agent and the site administrator can read it.',
    note: 'Enforced by row-level security',
  },
  {
    icon: ClipboardCheck,
    title: 'Watch it move',
    body: 'A parent sees the status trail of their own enquiry, never a staff note. Staff move a lead forward, agents add a note, and every change is recorded.',
    note: 'Four dashboards, one record',
  },
] as const

export function JourneyStory() {
  const reduceMotion = usePrefersReducedMotion()
  // whileInView needs IntersectionObserver; without it (an old browser, a test
  // DOM) the story renders as a plain list rather than crashing the page.
  const canObserve = typeof window !== 'undefined' && 'IntersectionObserver' in window
  const containerRef = useRef<HTMLOListElement>(null)
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 70%', 'end 70%'],
  })
  const lineScale = useSpring(scrollYProgress, { stiffness: 90, damping: 26, restDelta: 0.001 })
  const animated = !reduceMotion && canObserve

  return (
    <ol ref={containerRef} className="relative mt-10 space-y-10 border-l border-sand pl-8 sm:space-y-12 sm:pl-12">
      {/* The travelling line. Decorative, so it is safe to remove entirely. */}
      {animated ? (
        <motion.span
          aria-hidden="true"
          style={{ scaleY: lineScale }}
          className="absolute -left-px top-0 h-full w-px origin-top bg-gold"
        />
      ) : null}

      {STEPS.map((step, index) => (
        <li key={step.title} className="relative">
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
              <p className="mt-2 max-w-2xl text-[0.9375rem] leading-relaxed text-muted">{step.body}</p>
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
              <p className="mt-2 max-w-2xl text-[0.9375rem] leading-relaxed text-muted">{step.body}</p>
              <p className="mt-3 text-xs uppercase tracking-wide text-gold-deep">{step.note}</p>
            </motion.div>
          )}
        </li>
      ))}
    </ol>
  )
}
