import { ArrowRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusChip } from '@/components/enquiry/StatusChip'
import { timeAgo } from '@/lib/dates'
import { classLabel } from '@/lib/format'
import { statusMeta, type EnquirySummary } from '@/types/enquiry'

/**
 * A lead card on the school/agent/admin board. Interactive controls stay
 * outside the title link: a link inside a button (or the other way round) is
 * invalid HTML and breaks keyboard navigation.
 */
export function LeadCard({
  enquiry,
  detailHref,
  children,
}: {
  enquiry: EnquirySummary
  detailHref: string
  children?: React.ReactNode
}) {
  return (
    <article className="border border-sand bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-heading text-[0.9375rem] font-semibold leading-snug text-ink">
            <Link
              to={detailHref}
              className="rounded-sm underline decoration-sand-deep decoration-1 underline-offset-4 hover:decoration-forest"
            >
              {enquiry.studentName || 'Enquiry'}
            </Link>
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            {classLabel(enquiry.studentGrade)} · {enquiry.schoolName}
          </p>
        </div>
        <StatusChip status={enquiry.status} short />
      </div>

      <dl className="mt-3 space-y-1 text-xs text-muted">
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">Assigned agent</dt>
          <dd>
            {enquiry.assignedAgentName ? (
              <>Agent: {enquiry.assignedAgentName}</>
            ) : (
              <span className="text-muted/80">No agent assigned</span>
            )}
          </dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">Last update</dt>
          <dd>
            Updated <time dateTime={enquiry.updatedAt}>{timeAgo(enquiry.updatedAt)}</time>
          </dd>
        </div>
      </dl>

      {children ? <div className="mt-3 border-t border-sand pt-3">{children}</div> : null}
    </article>
  )
}

/** The parent's version: their own enquiry, reading like a letter, not a lead. */
export function EnquiryCard({
  enquiry,
  detailHref,
}: {
  enquiry: EnquirySummary
  detailHref: string
}) {
  const meta = statusMeta(enquiry.status)
  return (
    <article className="border border-sand bg-white">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand px-5 py-4">
        <div className="min-w-0">
          <h2 className="font-heading text-lg font-semibold leading-snug text-ink">
            <Link
              to={detailHref}
              className="rounded-sm underline decoration-sand-deep decoration-1 underline-offset-4 hover:decoration-forest"
            >
              {enquiry.schoolName}
            </Link>
          </h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
            <MapPin className="size-3.5" aria-hidden="true" />
            For {enquiry.studentName || 'your child'} · {classLabel(enquiry.studentGrade)}
          </p>
        </div>
        <StatusChip status={enquiry.status} />
      </div>
      <div className="px-5 py-4">
        <p className="text-sm leading-relaxed text-muted">{meta.parentCopy}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted">
            Updated <time dateTime={enquiry.updatedAt}>{timeAgo(enquiry.updatedAt)}</time>
          </p>
          <Link
            to={detailHref}
            className="inline-flex items-center gap-1.5 rounded-sm font-heading text-sm font-semibold text-navy underline decoration-sand-deep underline-offset-4 hover:decoration-forest"
          >
            Follow this enquiry
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )
}
