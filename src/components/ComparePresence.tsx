import { cn } from '@/lib/utils'

/**
 * The visible half of effect 5: a live pulse for each person comparing right
 * now, and a dot beside the school they are looking at.
 *
 * Everything here is `aria-live="polite"`: the count is useful information and a
 * screen reader should hear it change, but it must never interrupt. With no
 * Supabase, or nobody else around, the component renders nothing at all — no
 * "0 people" badge, no empty row.
 */
export function ComparePresence({
  watchers,
  className,
}: {
  watchers: { id: string; schools: string[] }[]
  className?: string
}) {
  if (!watchers.length) return null

  const heads = watchers.length === 1 ? '1 other parent' : `${watchers.length} other parents`

  return (
    <p
      aria-live="polite"
      className={cn(
        'glass-surface inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium text-navy',
        className,
      )}
    >
      <span className="relative flex size-2 items-center justify-center" aria-hidden="true">
        <span className="absolute inline-flex size-2 animate-ping rounded-full bg-forest opacity-75" />
        <span className="relative inline-flex size-2 rounded-full bg-forest" />
      </span>
      {heads} comparing now
    </p>
  )
}

/** A dot beside a column whose school somebody else currently has on screen. */
export function WatchingDot({ count }: { count: number }) {
  if (!count) return null

  return (
    <span
      className="ml-1 inline-flex items-center gap-0.5 align-middle"
      title={`${count} ${count === 1 ? 'person is' : 'people are'} looking at this school`}
    >
      {Array.from({ length: Math.min(count, 3) }, (_, index) => (
        <span
          key={index}
          className="size-1.5 rounded-full bg-forest"
          style={{ animation: `be-presence-pulse 1.8s ease-in-out ${index * 220}ms infinite` }}
          aria-hidden="true"
        />
      ))}
      <span className="sr-only">
        {count} {count === 1 ? 'person is' : 'people are'} looking at this school
      </span>
    </span>
  )
}
