import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'

/**
 * Animated flipbook, effect 30, sitting next to the stop-motion treatment
 * (effect 31) used for the disclosure text.
 *
 * Six hand-built frames of the same little scene, each made visible for exactly
 * one sixth of the loop with `steps()`. No sprite sheet, no image request: the
 * frames are SVG, so the "film" costs a few hundred bytes and stays sharp on any
 * density. `steps()` is the whole trick — a linear fade between frames reads as a
 * cross-dissolve, not a flipbook.
 */
const FRAMES = 6

export function Flipbook({
  className,
  duration = 1440,
  label,
}: {
  className?: string
  duration?: number
  label?: string
}) {
  return (
    <div
      className={cn('relative', className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {Array.from({ length: FRAMES }, (_, frame) => (
        <span
          key={frame}
          className="flip-frame absolute inset-0"
          data-frame={frame}
          style={
            {
              '--frame-index': frame,
              '--frame-count': FRAMES,
              '--flip-duration': `${duration}ms`,
              animationDelay: `${(frame * duration) / FRAMES}ms`,
              animationDuration: `${duration}ms`,
            } as CSSProperties
          }
        >
          <svg viewBox="0 0 120 80" className="h-full w-full" fill="none" aria-hidden="true">
            {/* the ground line and the sun are constant: the film is the bus */}
            <path d="M2 64 H118" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.5" />
            <circle cx={96 + frame * 2} cy={16 + frame} r="7" fill="currentColor" fillOpacity="0.28" />
            <rect
              x={8 + frame * 17}
              y="38"
              width="42"
              height="22"
              rx="4"
              fill="currentColor"
              fillOpacity="0.85"
            />
            <rect
              x={12 + frame * 17}
              y="43"
              width="10"
              height="8"
              rx="1.5"
              fill="var(--color-ivory)"
              fillOpacity="0.9"
            />
            <rect
              x={26 + frame * 17}
              y="43"
              width="10"
              height="8"
              rx="1.5"
              fill="var(--color-ivory)"
              fillOpacity="0.9"
            />
            <circle cx={18 + frame * 17} cy="62" r="4" fill="var(--color-navy-deep)" />
            <circle cx={40 + frame * 17} cy="62" r="4" fill="var(--color-navy-deep)" />
            {/* dust: the only thing that changes shape between frames */}
            <circle cx={2 + frame * 17} cy={58 - (frame % 2) * 2} r={1.6 + (frame % 3)} fill="currentColor" fillOpacity="0.3" />
          </svg>
        </span>
      ))}
      {/* The first frame is the one that shows without motion. */}
      <span className="sr-only">{label}</span>
    </div>
  )
}
