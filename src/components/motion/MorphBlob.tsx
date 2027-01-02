import { cn } from '@/lib/utils'

/**
 * Morphing, effect 9: one shape that continuously changes silhouette.
 *
 * SVG path morphing needs equal command counts on both sides and a library to
 * interpolate between them; a `border-radius` keyframe gets the same liquid
 * read on a small element for nothing. The blob is deliberately small, low
 * contrast and behind the content — it is a mood, not an object — and with
 * motion off it is a plain rounded square, which is exactly what it looks like
 * mid-morph anyway.
 */
export function MorphBlob({
  className,
  duration = 14,
  tone = 'gold',
}: {
  className?: string
  duration?: number
  tone?: 'gold' | 'forest' | 'lilac'
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'morph-blob pointer-events-none absolute',
        tone === 'gold' && 'bg-gold/25',
        tone === 'forest' && 'bg-forest/20',
        tone === 'lilac' && 'bg-lilac/20',
        className,
      )}
      style={{ animationDuration: `${duration}s` }}
    />
  )
}
