import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ROLE_LABELS, useAuth } from '@/lib/auth'
import { formatTime } from '@/lib/dates'
import { ENQUIRY_STATUSES, STATUS_META } from '@/types/enquiry'

/**
 * Frame shared by every dashboard: who you are, what this screen is, and when
 * it last spoke to the database. "Live" is a specific claim — the board refreshes
 * on an interval and whenever the tab regains focus — so the timestamp is part
 * of the interface rather than a footnote.
 */
export function DashboardShell({
  eyebrow,
  title,
  intro,
  lastLoadedAt,
  onRefresh,
  refreshing,
  counts,
  children,
}: {
  eyebrow: string
  title: string
  intro: string
  lastLoadedAt: Date | null
  onRefresh: () => void
  refreshing?: boolean
  counts?: Record<string, number> | null
  children: ReactNode
}) {
  const { profile } = useAuth()

  const total = counts
    ? ENQUIRY_STATUSES.reduce((sum, status) => sum + (counts[status] ?? 0), 0)
    : null

  return (
    <div className="wrap py-10 sm:py-14">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">{eyebrow}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="display-2">{title}</h1>
            {profile ? <Badge variant="soft">{ROLE_LABELS[profile.role]}</Badge> : null}
          </div>
          <p className="lede mt-3 max-w-2xl">{intro}</p>
        </div>

        <div className="flex flex-col items-end gap-2">
          <Button variant="outline" size="sm" onClick={onRefresh} disabled={refreshing}>
            <RefreshCw className={refreshing ? 'animate-spin' : undefined} aria-hidden="true" />
            {refreshing ? 'Checking…' : 'Refresh'}
          </Button>
          <p className="text-xs text-muted" aria-live="polite">
            Last checked {formatTime(lastLoadedAt)}
          </p>
          <Link
            to="/app"
            className="text-xs text-muted underline decoration-sand-deep underline-offset-4 hover:decoration-forest"
          >
            Account details
          </Link>
        </div>
      </div>

      {counts && total !== null ? (
        <div className="neu-surface mt-6 flex flex-wrap items-center gap-2 rounded-2xl p-3">
          <Badge variant="outline">{total} total</Badge>
          {ENQUIRY_STATUSES.map((status) => (
            <span key={status} className="inline-flex items-center gap-1.5">
              <Badge className={STATUS_META[status].className}>
                {STATUS_META[status].short}
                <span className="tabular-nums">{counts[status] ?? 0}</span>
              </Badge>
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-8">{children}</div>
    </div>
  )
}

/** Shared alert block in the dashboards' own palette. */
export function DashboardAlert({
  title,
  children,
  onRetry,
}: {
  title: string
  children: ReactNode
  onRetry?: () => void
}) {
  return (
    <div role="alert" className="border border-red-200 bg-red-50 px-5 py-4 text-red-900">
      <p className="font-heading text-sm font-semibold">{title}</p>
      <p className="mt-1 text-sm leading-relaxed text-red-900/85">{children}</p>
      {onRetry ? (
        <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  )
}
