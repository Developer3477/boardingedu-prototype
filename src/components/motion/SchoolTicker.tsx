import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { SCHOOLS } from '@/data/schools'
import { cn } from '@/lib/utils'

/**
 * Vertical/horizontal scrolling effect 15, in its horizontal form: a strip of
 * school names that travels at a walking pace and stops the moment a pointer or
 * the keyboard arrives.
 *
 * The list is rendered twice and the track translates by exactly -50%, which is
 * what makes the loop seamless: the second copy is `aria-hidden`, so a screen
 * reader hears each school once. The links remain real links — pausing on
 * `:focus-within` is what keeps a moving target from being a trap.
 */
export function SchoolTicker({ className }: { className?: string }) {
  const items = SCHOOLS.slice(0, 9)

  const row = (copy: 'a' | 'b') => (
    <ul
      className="flex shrink-0 items-center gap-6 pr-6 sm:gap-10 sm:pr-10"
      aria-hidden={copy === 'b' ? true : undefined}
    >
      {items.map((school) => (
        <li key={`${copy}-${school.slug}`} className="flex items-center gap-3 whitespace-nowrap">
          <span className="size-1.5 rounded-full bg-gold" aria-hidden="true" />
          <Link
            to={`/schools/${school.slug}`}
            className="font-heading text-sm font-bold text-navy underline-offset-4 hover:underline sm:text-base"
            tabIndex={copy === 'b' ? -1 : undefined}
          >
            {school.name}
          </Link>
          <span className="text-xs text-muted sm:text-sm">
            {school.city}, {school.state}
          </span>
        </li>
      ))}
    </ul>
  )

  return (
    <div
      className={cn(
        'marquee relative overflow-hidden border-y border-sand bg-ivory-deep py-3',
        className,
      )}
    >
      <div className="marquee-track">
        {row('a')}
        {row('b')}
      </div>
      {/* The edges fade rather than cut, so the strip reads as continuing. */}
      <Fragment>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-ivory-deep to-transparent sm:w-16"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-ivory-deep to-transparent sm:w-16"
        />
      </Fragment>
    </div>
  )
}
