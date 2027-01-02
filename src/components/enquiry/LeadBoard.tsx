import { ArrowRight } from 'lucide-react'
import { LeadCard } from '@/components/enquiry/Cards'
import { Button } from '@/components/ui/button'
import { ENQUIRY_STATUSES, STATUS_META, nextStatuses, type EnquiryStatus, type EnquirySummary } from '@/types/enquiry'

/**
 * The lead board: one column per status, in workflow order.
 *
 * Columns stack on a phone rather than scrolling sideways — a work queue you
 * have to swipe to read is a work queue people stop reading. Each card offers
 * the single next step; anything else lives on the detail page, which keeps the
 * board scannable and the keyboard order sane.
 */
export function LeadBoard({
  enquiries,
  detailHref,
  busyId,
  onAdvance,
}: {
  enquiries: EnquirySummary[]
  detailHref: (id: string) => string
  busyId: string | null
  onAdvance: (id: string, next: EnquiryStatus) => void
}) {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-5">
      {ENQUIRY_STATUSES.map((status) => {
        const column = enquiries.filter((enquiry) => enquiry.status === status)
        const meta = STATUS_META[status]
        return (
          <section key={status} aria-labelledby={`column-${status}`} className="min-w-0">
            <div className="flex items-baseline justify-between gap-2 border-b border-sand-deep pb-2">
              <h2
                id={`column-${status}`}
                className="font-heading text-sm font-semibold uppercase tracking-wide text-navy"
              >
                {meta.label}
              </h2>
              <span className="text-xs tabular-nums text-muted">{column.length}</span>
            </div>

            <div className="mt-3 space-y-3">
              {column.length === 0 ? (
                <p className="border border-dashed border-sand-deep px-3 py-6 text-center text-xs leading-relaxed text-muted">
                  Nothing here
                </p>
              ) : (
                column.map((enquiry) => {
                  const [next] = nextStatuses(enquiry.status)
                  return (
                    <LeadCard key={enquiry.id} enquiry={enquiry} detailHref={detailHref(enquiry.id)}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[0.6875rem] uppercase tracking-wide text-muted">
                          {enquiry.parentName || 'Parent'}
                        </span>
                        {next ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busyId === enquiry.id}
                            onClick={() => onAdvance(enquiry.id, next)}
                          >
                            {busyId === enquiry.id ? 'Saving…' : STATUS_META[next].short}
                            <ArrowRight aria-hidden="true" />
                          </Button>
                        ) : null}
                      </div>
                    </LeadCard>
                  )
                })
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}
