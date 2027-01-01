import { AlertTriangle, SearchX } from 'lucide-react'
import type * as React from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** Shared empty state. Its phrasing is a decision: never blame the user. */
export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: {
  title: string
  description: string
  icon?: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-start gap-4 border border-dashed border-sand-deep bg-white/60 px-6 py-12 sm:px-10',
        className,
      )}
    >
      <span className="flex size-11 items-center justify-center rounded-sm bg-forest/10 text-forest">
        {icon ?? <SearchX className="size-5" aria-hidden="true" />}
      </span>
      <div className="max-w-prose">
        <h2 className="display-3">{title}</h2>
        <p className="mt-2 text-[0.9375rem] text-muted">{description}</p>
      </div>
      {action}
    </div>
  )
}

export function ErrorState({
  title = 'Something went wrong',
  description,
  onRetry,
  className,
}: {
  title?: string
  description: string
  onRetry?: () => void
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn('border border-red-200 bg-red-50 px-6 py-8 text-left', className)}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-700" aria-hidden="true" />
        <div>
          <h2 className="display-3 text-red-900">{title}</h2>
          <p className="mt-2 max-w-prose text-[0.9375rem] text-red-900/80">{description}</p>
          {onRetry ? (
            <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
              Try again
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}

/** Skeleton used while a list is getting ready. */
export function CardSkeletons({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="border border-sand bg-white">
          <div className="h-24 animate-pulse bg-ivory-deep" />
          <div className="space-y-3 p-5">
            <div className="h-4 w-2/3 animate-pulse rounded bg-sand" />
            <div className="h-3 w-1/3 animate-pulse rounded bg-sand" />
            <div className="h-3 w-full animate-pulse rounded bg-sand" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Route-level fallback while a lazily loaded page chunk arrives. */
export function PageLoading() {
  return (
    <div className="wrap py-16" aria-busy="true">
      <p className="sr-only" role="status">
        Loading page
      </p>
      <div className="h-3 w-24 animate-pulse rounded bg-sand" />
      <div className="mt-4 h-10 w-2/3 max-w-xl animate-pulse rounded bg-sand" />
      <div className="mt-3 h-4 w-1/2 max-w-md animate-pulse rounded bg-sand" />
      <div className="mt-10">
        <CardSkeletons count={4} />
      </div>
    </div>
  )
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-sm text-muted">
      <span
        className="size-4 animate-spin rounded-full border-2 border-sand-deep border-t-forest"
        aria-hidden="true"
      />
      {label}
    </span>
  )
}
