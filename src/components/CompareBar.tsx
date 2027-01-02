import { X } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { pluralise } from '@/lib/format'
import { useCompare } from '@/lib/useCompare'

/**
 * Persistent summary of the compare list. Hidden on the compare page itself,
 * where the same information is already on screen.
 */
export function CompareBar() {
  const { slugs, clear, isFull, max } = useCompare()
  const { pathname } = useLocation()

  const onComparePage = pathname === '/compare'
  const visible = slugs.length > 0 && !onComparePage

  return (
    <div
      aria-live="polite"
      className={
        visible
          ? 'glass-surface fixed inset-x-0 bottom-0 z-30 rounded-none border-t border-sand shadow-[0_-8px_24px_-16px_rgba(20,43,69,0.35)]'
          : 'sr-only'
      }
    >
      {visible ? (
        // `pb` carries the safe-area inset: the bar is pinned to the bottom edge,
        // which on a notched phone is where the home-indicator gesture lives.
        // Without it the Compare button sits in the swipe-up zone.
        <div
          className="wrap flex flex-wrap items-center justify-between gap-3 pt-3"
          style={{ paddingBottom: 'calc(0.75rem + var(--safe-bottom))' }}
        >
          <div className="text-sm">
            <p className="font-heading font-semibold text-navy">
              {pluralise(slugs.length, 'school')} selected
              <span className="font-sans font-normal text-muted"> of {max}</span>
            </p>
            {isFull ? (
              <p className="mt-0.5 text-xs text-gold-deep">
                Compare holds {max} schools. Remove one to add another.
              </p>
            ) : (
              <p className="mt-0.5 text-xs text-muted">Add up to {max} to compare side by side.</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={clear}>
              <X aria-hidden="true" />
              Clear
            </Button>
            <Button asChild size="sm">
              <Link to="/compare">Compare now</Link>
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
