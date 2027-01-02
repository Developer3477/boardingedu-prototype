import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Building2, Globe, Mail, Phone, RefreshCw, UserRound } from 'lucide-react'
import { RequireRole } from '@/components/auth/RequireRole'
import { FormAlert } from '@/components/auth/AuthCard'
import { Skeleton } from '@/components/enquiry/Skeleton'
import { EmptyState, ErrorState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import {
  APPLICATION_STATUSES,
  STATUS_META,
  fetchInstituteApplications,
  reviewInstituteApplication,
  type ApplicationStatus,
  type InstituteApplication,
} from '@/lib/instituteApplications'
import { formatDateTime, formatTime } from '@/lib/dates'
import { useAsyncData } from '@/lib/useAsyncData'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

const POLL_MS = 20_000

const STATUS_ORDER: Record<ApplicationStatus, number> = {
  new: 0,
  reviewing: 1,
  approved: 2,
  declined: 3,
}

/**
 * The administrator's queue for institute registration.
 *
 * Approval is a decision recorded here — nothing else. Creating the school
 * account and the listing is two owner-level SQL steps, deliberately not
 * automated from a browser; see docs/institute-registration.md.
 */
export function InstituteRequestsPage() {
  return (
    <RequireRole roles={['admin']}>
      <RequestQueue />
    </RequireRole>
  )
}

function RequestQueue() {
  useDocumentTitle('Institute requests')
  const queue = useAsyncData('institute-requests', fetchInstituteApplications, { pollMs: POLL_MS })

  const rows = [...(queue.data ?? [])].sort(
    (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || b.createdAt.localeCompare(a.createdAt),
  )
  const waiting = rows.filter((row) => row.status === 'new' || row.status === 'reviewing').length

  return (
    <div className="wrap py-10 sm:py-14">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">Administrator</p>
          <h1 className="display-2 mt-2">Institute requests</h1>
          <p className="lede mt-3 max-w-2xl">
            Schools asking to be listed, or asking to take over a listing that is already on the
            site. A decision here is recorded against the request; it does not create an account or a
            listing by itself.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={queue.reload}
            disabled={queue.loading && rows.length > 0}
          >
            <RefreshCw className={queue.loading && rows.length > 0 ? 'animate-spin' : undefined} aria-hidden="true" />
            {queue.loading && rows.length > 0 ? 'Checking…' : 'Refresh'}
          </Button>
          <p className="text-xs text-muted" aria-live="polite">
            Last checked {formatTime(queue.lastLoadedAt)}
          </p>
          <Link to="/app/admin" className="text-xs font-medium text-forest-deep underline underline-offset-2">
            Back to every enquiry
          </Link>
        </div>
      </div>

      <p className="mt-6 inline-flex items-center gap-2 border border-sand bg-ivory-deep px-3 py-2 text-sm text-muted">
        <Building2 className="size-4 text-gold-deep" aria-hidden="true" />
        {queue.data
          ? `${waiting} waiting · ${rows.length} in total`
          : 'Loading the queue…'}
      </p>

      {queue.error ? (
        <ErrorState
          className="mt-6"
          title="We could not load the requests"
          description={queue.error}
          onRetry={queue.reload}
        />
      ) : null}

      {queue.loading && rows.length === 0 ? (
        <div className="mt-6">
          <Skeleton rows={3} />
        </div>
      ) : null}

      {!queue.loading && !queue.error && rows.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={<Building2 className="size-5" aria-hidden="true" />}
          title="No requests yet"
          description="Nothing has been sent from the registration page. Requests appear here the moment a signed-in school office submits one."
          action={
            <Button asChild variant="outline">
              <Link to="/register-institute">Open the registration page</Link>
            </Button>
          }
        />
      ) : null}

      {rows.length > 0 ? (
        <ul className="mt-6 space-y-5">
          {rows.map((row) => (
            <RequestCard key={row.id} row={row} onReviewed={queue.reload} />
          ))}
        </ul>
      ) : null}

      <p className="mt-8 max-w-2xl text-xs leading-relaxed text-muted">
        Approving does not make a listing public and does not give anybody a login. The account
        (<span className="font-medium text-ink">role = school</span>) and the school record are added
        by the project owner by hand, and only then does the school dashboard show anything. No
        listing is published with details the school has not stated.
      </p>
    </div>
  )
}

function RequestCard({ row, onReviewed }: { row: InstituteApplication; onReviewed: () => void }) {
  const meta = STATUS_META[row.status]
  const [status, setStatus] = useState<ApplicationStatus>(row.status)
  const [note, setNote] = useState(row.reviewNote)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const dirty = status !== row.status || note !== row.reviewNote

  async function save() {
    setBusy(true)
    setError(null)
    setSaved(false)
    try {
      await reviewInstituteApplication(row.id, { status, note })
      setSaved(true)
      onReviewed()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'That decision did not go through.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="border border-sand bg-white px-5 py-6 sm:px-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={meta.tone}>{meta.label}</Badge>
            <Badge variant="outline">
              {row.interest === 'claim' ? 'Claims an existing listing' : 'New listing'}
            </Badge>
            <span className="text-xs text-muted">Sent {formatDateTime(row.createdAt)}</span>
          </div>
          <h2 className="display-3 mt-2">{row.instituteName}</h2>
          <p className="text-sm text-muted">
            {row.city}, {row.state}
            {row.claimedSlug ? ` · points at “${row.claimedSlug}”` : ''}
          </p>
        </div>
        <p className="text-xs text-muted">Ref {row.id.slice(0, 8)}</p>
      </div>

      <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
        <div className="flex items-start gap-2">
          <UserRound className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />
          <div>
            <dt className="sr-only">Contact</dt>
            <dd className="text-ink">
              {row.contactName}
              {row.contactRole ? <span className="text-muted"> · {row.contactRole}</span> : null}
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <Mail className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />
          <div>
            <dt className="sr-only">Email</dt>
            <dd>
              <a className="text-forest-deep underline underline-offset-2" href={`mailto:${row.contactEmail}`}>
                {row.contactEmail}
              </a>
            </dd>
          </div>
        </div>
        {row.contactPhone ? (
          <div className="flex items-start gap-2">
            <Phone className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />
            <div>
              <dt className="sr-only">Phone</dt>
              <dd className="text-ink">{row.contactPhone}</dd>
            </div>
          </div>
        ) : null}
        {row.website ? (
          <div className="flex items-start gap-2">
            <Globe className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />
            <div>
              <dt className="sr-only">Website</dt>
              <dd>
                <a
                  className="text-forest-deep underline underline-offset-2"
                  href={row.website}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  {row.website}
                </a>
              </dd>
            </div>
          </div>
        ) : null}
      </dl>

      {row.message ? (
        <p className="mt-4 border-l-2 border-sand-deep pl-3 text-sm leading-relaxed text-ink">
          {row.message}
        </p>
      ) : null}

      <div className="mt-5 grid gap-4 border-t border-sand pt-5 sm:grid-cols-[12rem_minmax(0,1fr)_auto] sm:items-end">
        <div className="space-y-1.5">
          <Label htmlFor={`status-${row.id}`}>Decision</Label>
          <Select
            id={`status-${row.id}`}
            value={status}
            onChange={(event) => {
              setSaved(false)
              setStatus(event.target.value as ApplicationStatus)
            }}
            options={APPLICATION_STATUSES.map((value) => ({ value, label: STATUS_META[value].label }))}
            disabled={busy}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`note-${row.id}`}>Note for the school</Label>
          <input
            id={`note-${row.id}`}
            type="text"
            value={note}
            onChange={(event) => {
              setSaved(false)
              setNote(event.target.value)
            }}
            disabled={busy}
            maxLength={500}
            placeholder="What happens next, in a sentence."
            className="h-11 w-full rounded-sm border border-sand-deep bg-white px-3 text-[0.9375rem] text-ink focus:border-forest focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          />
        </div>
        <Button variant="primary" onClick={save} disabled={busy || !dirty}>
          {busy ? 'Saving…' : 'Save decision'}
        </Button>
      </div>

      {error ? (
        <div className="mt-4">
          <FormAlert>{error}</FormAlert>
        </div>
      ) : null}

      {saved ? (
        <p role="status" className="mt-3 text-sm font-medium text-forest-deep">
          Decision saved. The school sees it on the registration page.
        </p>
      ) : null}
    </li>
  )
}
