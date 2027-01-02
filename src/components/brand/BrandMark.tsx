import { cn } from '@/lib/utils'

/**
 * The mark: a globe that is also an open book.
 *
 * The ring is the world; inside it, two pages meet at a spine, so the same
 * shape reads as "international" and as "education" without a second element.
 *
 * Geometry is fixed by measurement, not taste. At 32px and above this version
 * is drawn with a hairline ring, which is sharp and quiet. Below 32px the ring
 * and the page edges dissolve into grey mush, so small sizes use the solid-disc
 * variant generated in `scripts/build-brand-icons.mjs`; the favicon is never
 * this component. `docs/brand.md` records the pixels behind that decision.
 *
 * It is `currentColor` and `aria-hidden` by default, because the wordmark
 * beside it is the accessible name.
 */
export function BrandMark({
  className,
  title,
}: {
  className?: string
  /** Set only when the mark stands alone, with no text beside it. */
  title?: string
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn('size-8', className)}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      <circle cx="12" cy="12" r="9.4" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M6.4 9.6c2.3-.3 4.4.7 5.2 2.3v5.4c-1.3-1.2-3.5-1.9-5.7-1.5z"
        fill="currentColor"
      />
      <path
        d="M17.6 9.6c-2.3-.3-4.4.7-5.2 2.3v5.4c1.3-1.2 3.5-1.9 5.7-1.5z"
        fill="currentColor"
      />
    </svg>
  )
}
