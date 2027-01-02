import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'

/**
 * Ambient background motion, effect 20: a dot lattice masked into an ellipse so
 * it fades out before it reaches the page edges.
 *
 * The dots are a `radial-gradient` background, not 400 elements — one paint,
 * then a transform. `currentColor` means the caller sets the colour with a text
 * utility, which keeps it out of the token list.
 */
export function DotField({ className, opacity }: { className?: string; opacity?: number }) {
  return (
    <div
      aria-hidden="true"
      className={cn('dot-field', className)}
      style={opacity === undefined ? undefined : ({ '--dots-opacity': opacity } as CSSProperties)}
    />
  )
}
