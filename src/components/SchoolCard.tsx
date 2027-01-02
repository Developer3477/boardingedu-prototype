import { ArrowRight } from 'lucide-react'
import type { MouseEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CompareToggle } from '@/components/CompareToggle'
import { Motif } from '@/components/Motif'
import { Badge } from '@/components/ui/badge'
import { formatClassRange, formatFeeRange } from '@/lib/format'
import { photoSrcSet, photoUrl } from '@/lib/media'
import { useMotionEnabled } from '@/lib/motion'
import { isPlainLeftClick, plateTransitionName, withViewTransition } from '@/lib/viewTransition'
import { cn } from '@/lib/utils'
import type { School } from '@/types/school'

export function SchoolCard({ school, className }: { school: School; className?: string }) {
  const navigate = useNavigate()
  const reduceMotion = !useMotionEnabled()
  const href = `/schools/${school.slug}`

  /**
   * The card plate and the profile plate share a view-transition name, so the
   * plate grows into the profile header instead of the page hard-cutting. The
   * link still works without JavaScript, in a new tab, and with reduced motion.
   */
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!isPlainLeftClick(event)) return
    event.preventDefault()
    withViewTransition(() => navigate(href), { reduceMotion })
  }

  return (
    <article
      className={cn(
        'group flex flex-col border border-sand bg-white transition-shadow duration-200 hover:shadow-card',
        className,
      )}
    >
      <div
        className="relative aspect-[3/2] w-full overflow-hidden border-b border-sand bg-ivory-deep"
        style={{ viewTransitionName: plateTransitionName(school.slug) }}
      >
        {school.photo ? (
          /*
            Everything that can shift layout is fixed before the file arrives:
            the box is 3:2, the image fills it with `object-cover`, and the
            width/height attributes match the real 3:2 file. Lazy, because on a
            phone the tenth card is 4,000px below the fold.
          */
          <img
            src={photoUrl(school.photo.stem, 640)}
            srcSet={photoSrcSet(school.photo.stem)}
            sizes="(min-width: 640px) 45vw, 92vw"
            width={640}
            height={427}
            alt={school.photo.alt}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <Motif index={school.motif} />
        )}
        <Badge variant="demo" className="absolute right-3 top-3 bg-ivory/90">
          Demo data
        </Badge>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="eyebrow text-gold-deep">
          {school.city} · {school.state}
        </p>

        <h3 className="display-3 mt-2">
          <Link
            to={href}
            onClick={handleClick}
            className="rounded-sm decoration-sand-deep underline-offset-4 transition-colors hover:underline hover:decoration-forest"
          >
            {school.name}
          </Link>
        </h3>

        <p className="mt-1.5 text-sm text-muted">
          {school.gender} · {school.boardingType}
        </p>

        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-sand pt-4 text-sm">
          <div>
            <dt className="text-[0.75rem] uppercase tracking-wide text-muted">Fees</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {formatFeeRange(school.annualFeeMin, school.annualFeeMax)}
            </dd>
          </div>
          <div>
            <dt className="text-[0.75rem] uppercase tracking-wide text-muted">Boards</dt>
            <dd className="mt-0.5 font-medium text-ink">{school.boards.join(' · ')}</dd>
          </div>
          <div>
            <dt className="text-[0.75rem] uppercase tracking-wide text-muted">Grades</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {formatClassRange(school.gradesFrom, school.gradesTo)}
            </dd>
          </div>
          <div>
            <dt className="text-[0.75rem] uppercase tracking-wide text-muted">Scholarships</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {school.scholarships ? 'Fee remissions offered' : 'Not stated'}
            </dd>
          </div>
        </dl>

        <div className="mt-auto flex items-center justify-between gap-2 pt-5">
          <Link
            to={href}
            onClick={handleClick}
            className="inline-flex items-center gap-1.5 rounded-sm font-heading text-sm font-semibold text-navy underline decoration-transparent underline-offset-4 transition-colors hover:decoration-forest"
          >
            View profile
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
          <CompareToggle slug={school.slug} schoolName={school.name} />
        </div>
      </div>
    </article>
  )
}
