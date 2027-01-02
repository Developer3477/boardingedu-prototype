import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, MapPin } from 'lucide-react'
import { RequireRole } from '@/components/auth/RequireRole'
import { DashboardAlert, DashboardShell } from '@/components/enquiry/DashboardShell'
import { Skeleton } from '@/components/enquiry/Skeleton'
import { StatusChip } from '@/components/enquiry/StatusChip'
import { Timeline } from '@/components/enquiry/Timeline'
import { Button } from '@/components/ui/button'
import { fetchEnquiryDetail, fetchEnquiryEvents } from '@/lib/enquiries'
import { formatDate, formatDateTime } from '@/lib/dates'
import { classLabel } from '@/lib/format'
import { useAsyncData } from '@/lib/useAsyncData'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { statusMeta } from '@/types/enquiry'

const POLL_MS = 20_000

function ParentEnquiry() {
  useDocumentTitle('Your enquiry')
  const { id = '' } = useParams()

  const detail = useAsyncData(`parent-enquiry:${id}`, () => fetchEnquiryDetail(id), { pollMs: POLL_MS })
  const events = useAsyncData(`parent-enquiry-events:${id}`, () => fetchEnquiryEvents(id), {
    pollMs: POLL_MS,
  })

  const enquiry = detail.data

  return (
    <DashboardShell
      eyebrow="Parent dashboard"
      title={enquiry ? enquiry.schoolName : 'Your enquiry'}
      intro={
        enquiry
          ? `Enquiry for ${enquiry.studentName || 'your child'} in ${classLabel(enquiry.studentGrade)}, sent ${formatDate(enquiry.createdAt)}. This page checks for school updates every 20 seconds while it is open.`
          : 'Loading your enquiry.'
      }
      lastLoadedAt={detail.lastLoadedAt}
      onRefresh={() => {
        detail.reload()
        events.reload()
      }}
      refreshing={detail.loading && Boolean(enquiry)}
    >
      <div className="mb-6">
        <Link
          to="/app/parent"
          className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-navy underline decoration-sand-deep underline-offset-4 hover:decoration-forest"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          All your enquiries
        </Link>
      </div>

      {detail.error ? (
        <DashboardAlert title="We could not open this enquiry" onRetry={detail.reload}>
          {detail.error}
        </DashboardAlert>
      ) : null}

      {detail.loading && !enquiry ? <Skeleton rows={2} /> : null}

      {!detail.loading && !detail.error && !enquiry ? (
        <div className="border border-dashed border-sand-deep bg-white/60 px-6 py-10">
          <h2 className="display-3">This enquiry is not yours to read</h2>
          <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-muted">
            Either the link is wrong or it belongs to another account. The database refuses the read
            either way — this page cannot show what it does not receive.
          </p>
          <Button asChild variant="outline" className="mt-5">
            <Link to="/app/parent">Back to your enquiries</Link>
          </Button>
        </div>
      ) : null}

      {enquiry ? (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0">
            <section className="border border-sand bg-white px-5 py-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="display-3">Progress</h2>
                <StatusChip status={enquiry.status} />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {statusMeta(enquiry.status).parentCopy}
              </p>

              <div className="mt-6">
                {events.error ? (
                  <DashboardAlert title="The history did not load" onRetry={events.reload}>
                    {events.error}
                  </DashboardAlert>
                ) : events.loading && !events.data ? (
                  <Skeleton rows={2} />
                ) : (
                  <Timeline events={events.data ?? []} />
                )}
              </div>
            </section>
          </div>

          <aside className="space-y-5">
            <section className="border border-sand bg-white px-5 py-5">
              <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-navy">
                What you sent
              </h2>
              <dl className="mt-3 space-y-2.5 text-sm">
                <div>
                  <dt className="text-xs text-muted">Child</dt>
                  <dd className="font-medium text-ink">
                    {enquiry.studentName || '—'} · {classLabel(enquiry.studentGrade)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Email</dt>
                  <dd className="break-all font-medium text-ink">{enquiry.contactEmail}</dd>
                </div>
                {enquiry.contactPhone ? (
                  <div>
                    <dt className="text-xs text-muted">Phone</dt>
                    <dd className="font-medium text-ink">{enquiry.contactPhone}</dd>
                  </div>
                ) : null}
                <div>
                  <dt className="text-xs text-muted">Sent</dt>
                  <dd className="font-medium text-ink">{formatDateTime(enquiry.createdAt)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Agent</dt>
                  <dd className="font-medium text-ink">
                    {enquiry.assignedAgentName ?? 'No agent assigned'}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 whitespace-pre-line border-t border-sand pt-4 text-sm leading-relaxed text-muted">
                {enquiry.message}
              </p>
            </section>

            <section className="border border-sand bg-ivory-deep px-5 py-5">
              <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-navy">
                What you can see
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                You see this enquiry, its status changes and who it is assigned to. Internal notes
                between the school and an agent are not yours to read — the database does not send them
                to your account at all.
              </p>
              <ReadingNote />
            </section>
          </aside>
        </div>
      ) : null}
    </DashboardShell>
  )
}

function ReadingNote() {
  return (
    <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted">
      <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span>
        Every school listed here is fictional sample data. Do not send real personal details about a child.
      </span>
    </p>
  )
}

export function ParentEnquiryPage() {
  return (
    <RequireRole roles={['parent']}>
      <ParentEnquiry />
    </RequireRole>
  )
}
