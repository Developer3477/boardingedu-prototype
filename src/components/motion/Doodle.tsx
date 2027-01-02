import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'
import { useInView } from './useInView'

const PATHS = {
  underline:
    'M4 26 C 60 14, 130 34, 196 20 S 300 8, 356 22',
  arrow: 'M6 30 C 70 6, 150 6, 214 24 M198 10 C 206 16, 212 20, 216 25 C 209 26, 202 28, 196 30',
  circle: 'M60 8 C 20 12, 6 36, 22 52 C 44 72, 120 70, 148 52 C 170 36, 150 12, 96 8 C 70 6, 40 12, 30 22',
  bracketLeft: 'M26 4 C 12 22, 12 46, 26 64',
  bracketRight: 'M4 4 C 18 22, 18 46, 4 64',
} as const

export type DoodleKind = keyof typeof PATHS

/**
 * Doodle, effect 21, drawn as a self-drawing path (effect 8) — a hand-drawn
 * underline, arrow, circle or bracket annotation.
 *
 * The path length is measured at mount rather than hardcoded, so a new doodle
 * cannot silently start life half-drawn. `aria-hidden`: it is an annotation on
 * the words beside it, and the words already say everything it says.
 */
export function Doodle({
  kind = 'underline',
  className,
  delay = 0,
  viewBox = '0 0 360 64',
}: {
  kind?: DoodleKind
  className?: string
  delay?: number
  viewBox?: string
}) {
  const { ref, inView } = useInView<HTMLSpanElement>()

  return (
    <span ref={ref} aria-hidden="true" className={cn('pointer-events-none block', className)}>
      <svg viewBox={viewBox} fill="none" preserveAspectRatio="none" className="h-full w-full">
        <path
          d={PATHS[kind]}
          pathLength={1}
          className="doodle-path"
          data-drawn={inView ? 'true' : 'false'}
          style={
            {
              '--doodle-length': 1,
              '--doodle-delay': `${delay}ms`,
            } as CSSProperties
          }
        />
      </svg>
    </span>
  )
}
