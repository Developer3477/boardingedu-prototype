import { ArrowRight, MessageSquare, PhoneCall, UserCheck, UserMinus } from 'lucide-react'
import { StatusChip } from '@/components/enquiry/StatusChip'
import { formatDateTime } from '@/lib/dates'
import { ROLE_LABELS, type AppRole } from '@/lib/auth'
import type { EnquiryEvent } from '@/types/enquiry'
import { statusMeta } from '@/types/enquiry'

const ACTOR_LABEL: Record<string, string> = {
  parent: 'Parent',
  school: 'School office',
  agent: 'Education agent',
  admin: 'Administrator',
}

function actorLabel(role: string | null): string {
  if (!role) return ''
  return ACTOR_LABEL[role] ?? ROLE_LABELS[role as AppRole] ?? ''
}

function iconFor(event: EnquiryEvent) {
  switch (event.kind) {
    case 'status':
      return <ArrowRight className="size-3.5" aria-hidden="true" />
    case 'assigned':
      return <UserCheck className="size-3.5" aria-hidden="true" />
    case 'unassigned':
      return <UserMinus className="size-3.5" aria-hidden="true" />
    case 'note':
      return <MessageSquare className="size-3.5" aria-hidden="true" />
    default:
      return <PhoneCall className="size-3.5" aria-hidden="true" />
  }
}

function titleFor(event: EnquiryEvent): string {
  switch (event.kind) {
    case 'status':
      return event.toStatus ? `Moved to ${statusMeta(event.toStatus).label}` : 'Status changed'
    case 'assigned':
      return 'Assigned to an education agent'
    case 'unassigned':
      return 'Agent assignment cleared'
    case 'note':
      return 'Note'
    default:
      return 'Enquiry sent'
  }
}

/**
 * The enquiry timeline. Parents receive only the events RLS lets them see —
 * status changes and assignments, never internal notes — so this component
 * shows whatever it is given and does not try to filter.
 */
export function Timeline({ events }: { events: EnquiryEvent[] }) {
  if (events.length === 0) {
    return (
      <p className="text-sm leading-relaxed text-muted">
        Nothing has happened on this enquiry yet. The first update will appear here.
      </p>
    )
  }

  return (
    // eslint-disable-next-line jsx-a11y/no-redundant-roles -- Tailwind's preflight removes list-style, and Safari then drops list semantics, so this role restores them for VoiceOver
    <ol role="list" className="relative space-y-0">
      {events.map((event, index) => {
        const isNote = event.kind === 'note'
        return (
          <li key={event.id} className="relative flex gap-4 pb-6 last:pb-0">
            {/* The rail */}
            {index < events.length - 1 ? (
              <span
                aria-hidden="true"
                className="absolute left-[0.9375rem] top-8 h-[calc(100%-1rem)] w-px bg-sand-deep"
              />
            ) : null}
            <span
              className={
                isNote
                  ? 'relative z-10 mt-1 flex size-8 shrink-0 items-center justify-center rounded-full border border-gold-deep/40 bg-gold/15 text-gold-deep'
                  : 'relative z-10 mt-1 flex size-8 shrink-0 items-center justify-center rounded-full border border-forest/25 bg-forest/10 text-forest-deep'
              }
            >
              {iconFor(event)}
            </span>
            <div className="min-w-0 flex-1 pt-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <p className="font-heading text-sm font-semibold text-ink">{titleFor(event)}</p>
                {event.fromStatus && event.toStatus ? (
                  <span className="inline-flex items-center gap-1.5">
                    <StatusChip status={event.fromStatus} short className="opacity-70" />
                    <span aria-hidden="true" className="text-muted">
                      →
                    </span>
                    <StatusChip status={event.toStatus} short />
                  </span>
                ) : null}
                {isNote && event.actorRole ? (
                  <span className="text-xs text-muted">{actorLabel(event.actorRole)}</span>
                ) : null}
              </div>

              {event.note ? (
                <p
                  className={
                    isNote
                      ? 'mt-2 whitespace-pre-line border-l-2 border-gold/60 bg-gold/5 px-3 py-2 text-sm leading-relaxed text-ink'
                      : 'mt-1 text-sm leading-relaxed text-muted'
                  }
                >
                  {event.note}
                </p>
              ) : null}

              <p className="mt-1.5 text-xs text-muted">
                <time dateTime={event.createdAt}>{formatDateTime(event.createdAt)}</time>
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
