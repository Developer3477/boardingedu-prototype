import { useEffect, useRef, useState } from 'react'
import { useMotionEnabled } from '@/lib/motion'
import { cn } from '@/lib/utils'

/**
 * Scrollytelling, effect 2, on the width where it matters most: a phone.
 *
 * The five steps already scroll past in a list with a gold line filling behind
 * them. What a phone lacks is any sense of *where in the story* you are — the
 * heading has long gone off screen by step three. So a small sticky marker
 * tracks the active step and a bar fills with your progress.
 *
 * It is not decorative: the marker says "Step 3 of 5" and the step titles are
 * the real content below. It is `aria-hidden` on purpose — a live region
 * announcing a new number every time a thumb moves would be worse than silence,
 * and the `<ol>` already tells a screen reader exactly where it is.
 */
export function ScrollyProgress({
  count,
  current,
  className,
}: {
  count: number
  /** Zero-based index of the step currently in the middle of the viewport. */
  current: number
  className?: string
}) {
  const motionEnabled = useMotionEnabled()
  const progress = count > 1 ? current / (count - 1) : 0

  return (
    <div
      aria-hidden="true"
      className={cn(
        'glass-surface sticky top-[calc(var(--header-h)+0.5rem)] z-10 mb-6 flex items-center gap-3 rounded-full px-3 py-2 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-navy',
        className,
      )}
    >
      <span className="tabular-nums">
        Step {current + 1} of {count}
      </span>
      <span className="relative h-1 flex-1 overflow-hidden rounded-full bg-sand">
        <span
          className={cn('absolute inset-y-0 left-0 rounded-full bg-gold', motionEnabled && 'transition-[width] duration-300 ease-out')}
          style={{ width: `${Math.max(8, progress * 100)}%` }}
        />
      </span>
    </div>
  )
}

/**
 * Reports which of a set of child elements is closest to the middle of the
 * viewport. One observer with a narrow band, not a scroll listener.
 */
export function useActiveStep(count: number) {
  const refs = useRef<(HTMLElement | null)[]>([])
  const [active, setActive] = useState(0)

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const nodes = refs.current.filter((node): node is HTMLElement => Boolean(node))
    if (!nodes.length) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const index = nodes.indexOf(entry.target as HTMLElement)
          if (index >= 0) setActive(index)
        }
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 },
    )

    for (const node of nodes) observer.observe(node)
    return () => observer.disconnect()
  }, [count])

  const register = (index: number) => (node: HTMLElement | null) => {
    refs.current[index] = node
  }

  return { active, register }
}
