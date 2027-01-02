import { cn } from '@/lib/utils'

/**
 * Ambient background motion for dark sections: three wide, soft colour fields
 * drifting on a slow loop behind the content.
 *
 * Built from radial gradients rather than blurred elements on purpose. A 40rem
 * element carrying `filter: blur()` repaints expensively on a phone; a gradient
 * is painted once and then moved with `transform`, which the compositor can hand
 * to the GPU. Same look, a fraction of the cost.
 *
 * The wrapper is `aria-hidden` and `pointer-events-none`: it cannot be read,
 * focused or clicked, so it can never sit between a visitor and a link. Reduced
 * motion parks it — index.css cuts every animation to one 0.01ms iteration, and
 * the fields simply stay where they finished.
 */
export function Aurora({
  tone = 'dark',
  className,
  liquid = false,
}: {
  tone?: 'dark' | 'light'
  className?: string
  /**
   * Effect 17: run the fields through an SVG goo filter so the overlapping
   * blobs merge into one liquid shape. Desktop only — the filter is declared
   * inside a `min-width: 1024px` media query in index.css, so a phone never
   * pays for the extra full-resolution paint.
   */
  liquid?: boolean
}) {
  const dark = tone === 'dark'

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden',
        liquid && 'gooey',
        className,
      )}
    >
      <span
        className={cn(
          'aurora-field aurora-drift-a -left-32 -top-48 size-[42rem]',
          dark ? 'aurora-gold' : 'aurora-forest-soft',
        )}
      />
      <span
        className={cn(
          'aurora-field aurora-drift-b -right-40 top-8 size-[36rem]',
          dark ? 'aurora-forest' : 'aurora-gold-soft',
        )}
      />
      <span
        className={cn(
          'aurora-field aurora-drift-c -bottom-72 left-1/3 size-[40rem]',
          dark ? 'aurora-navy-soft' : 'aurora-navy-faint',
        )}
      />
    </div>
  )
}
