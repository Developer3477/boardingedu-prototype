import { photoSrcSet, photoUrl } from '@/lib/media'
import type { School } from '@/types/school'
import { cn } from '@/lib/utils'

/**
 * Mixed media, effect 16: photography, drawn line work, set type and a strip of
 * tape in one composition, each layer moving at a different rate on hover.
 *
 * The rule that keeps a collage from being noise is depth: three planes, three
 * speeds, one obvious focal point (the photograph). Everything else is a
 * frame — a hand-drawn bracket, a rotated caption, a strip of gold tape.
 *
 * Images keep their real dimensions and `sizes`, so the composition cannot
 * reflow while the photographs arrive.
 */
export function MixedMediaStrip({
  school,
  caption,
  className,
}: {
  school: School
  caption: string
  className?: string
}) {
  return (
    <figure className={cn('group relative', className)}>
      {/* plane 1: the drawn bracket, behind everything */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 300"
        className="absolute -left-3 -top-4 h-[calc(100%+2rem)] w-[calc(100%+1.5rem)] text-gold"
        fill="none"
      >
        <path
          d="M12 280 C 0 200, 0 90, 20 12 C 150 2, 300 2, 388 14"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="6 8"
          strokeOpacity="0.75"
        />
      </svg>

      {/* plane 2: the photograph */}
      <div className="relative aspect-[4/3] overflow-hidden rounded-sm border border-sand bg-ivory-deep shadow-card">
        {school.photo ? (
          <img
            src={photoUrl(school.photo.stem, 640)}
            srcSet={photoSrcSet(school.photo.stem)}
            sizes="(min-width: 1024px) 42vw, 92vw"
            width={640}
            height={427}
            alt={school.photo.alt}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : null}
        <span
          aria-hidden="true"
          className="absolute -top-2 left-6 h-5 w-24 -rotate-3 bg-gold/80"
        />
      </div>

      {/* plane 3: set type, lifted off the photograph */}
      <figcaption className="relative -mt-6 ml-6 inline-flex max-w-[18rem] -rotate-1 items-center gap-2 bg-navy px-4 py-2.5 font-heading text-[0.8125rem] font-bold leading-snug text-ivory shadow-lift transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:rotate-0">
        <span className="size-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
        {caption}
      </figcaption>
    </figure>
  )
}
