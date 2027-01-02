import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'

/**
 * Animated gradient, effect 18 — four radial fields drifting on separate clocks
 * behind a screen blend.
 *
 * It is `aria-hidden` and `pointer-events-none` and it sits under the content,
 * so it can never intercept a click or appear in the accessibility tree. The
 * animation lives entirely in CSS (`index.css` → `.mesh-layer-*`), which means
 * the reduced-motion and `VITE_MOTION=off` switches both work without this file
 * knowing they exist.
 */
export function MeshGradient({
  className,
  opacity,
}: {
  className?: string
  opacity?: number
}) {
  return (
    <div
      aria-hidden="true"
      className={cn('mesh-field', className)}
      style={opacity === undefined ? undefined : ({ '--mesh-opacity': opacity } as CSSProperties)}
    >
      <span className="mesh-layer mesh-layer-a" />
      <span className="mesh-layer mesh-layer-b" />
      <span className="mesh-layer mesh-layer-c" />
      <span className="mesh-layer mesh-layer-d" />
    </div>
  )
}
