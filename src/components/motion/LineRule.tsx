import { cn } from '@/lib/utils'
import { useInView } from './useInView'

/**
 * Line animation, effect 7: a rule that draws itself from left to right when it
 * scrolls into view.
 *
 * `scaleX` on a 1px element is a compositor transform, so this costs nothing to
 * scroll past. Without motion — or without an observer — the rule is simply
 * already drawn.
 */
export function LineRule({
  className,
  delay = 0,
  thickness = 1,
}: {
  className?: string
  delay?: number
  thickness?: number
}) {
  const { ref, inView } = useInView<HTMLSpanElement>()

  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-drawn={inView ? 'true' : 'false'}
      className={cn('draw-rule', className)}
      style={{ height: thickness, transitionDelay: `${delay}ms` }}
    />
  )
}
