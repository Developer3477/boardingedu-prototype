/** Domain types for enquiries, shared by every dashboard. */

export const ENQUIRY_STATUSES = [
  'new',
  'contacted',
  'visit_scheduled',
  'offer',
  'closed',
] as const

export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number]

export interface StatusMeta {
  label: string
  /** Short form for board columns and chips on a phone. */
  short: string
  /** One line a parent can read without knowing the workflow. */
  parentCopy: string
  /** Tailwind classes for the chip; every pair is computed in the README. */
  className: string
  /** Which board column it belongs to, in workflow order. */
  order: number
}

export const STATUS_META: Record<EnquiryStatus, StatusMeta> = {
  new: {
    label: 'New',
    short: 'New',
    parentCopy: 'The school has your enquiry and has not replied yet.',
    className: 'border-navy/20 bg-navy/5 text-navy',
    order: 0,
  },
  contacted: {
    label: 'Contacted',
    short: 'Contacted',
    parentCopy: 'Someone from the school has been in touch.',
    className: 'border-forest/25 bg-forest/10 text-forest-deep',
    order: 1,
  },
  visit_scheduled: {
    label: 'Visit booked',
    short: 'Visit',
    parentCopy: 'A campus visit is being arranged.',
    className: 'border-gold-deep/40 bg-gold/15 text-gold-deep',
    order: 2,
  },
  offer: {
    label: 'Offer',
    short: 'Offer',
    parentCopy: 'The school has made an offer.',
    className: 'border-forest-deep/30 bg-forest-deep/10 text-forest-deep',
    order: 3,
  },
  closed: {
    label: 'Closed',
    short: 'Closed',
    parentCopy: 'This enquiry is finished.',
    className: 'border-muted/30 bg-ivory-deep text-muted',
    order: 4,
  },
}

export function isEnquiryStatus(value: unknown): value is EnquiryStatus {
  return typeof value === 'string' && (ENQUIRY_STATUSES as readonly string[]).includes(value)
}

export function statusMeta(status: string): StatusMeta {
  return isEnquiryStatus(status) ? STATUS_META[status] : STATUS_META.new
}

/**
 * The statuses a given status may move to. Forward only, plus `closed` from
 * anywhere — mirrored by public.set_enquiry_status(), which is the only writer.
 */
export function nextStatuses(status: EnquiryStatus): EnquiryStatus[] {
  if (status === 'closed') return []
  const current = STATUS_META[status].order
  return ENQUIRY_STATUSES.filter(
    (candidate) =>
      candidate === 'closed' || STATUS_META[candidate].order > current,
  )
}

export interface EnquirySummary {
  id: string
  schoolId: string
  schoolName: string
  schoolSlug: string
  studentName: string
  studentGrade: number
  status: EnquiryStatus
  assignedAgentId: string | null
  assignedAgentName: string | null
  parentName: string
  contactEmail: string
  createdAt: string
  updatedAt: string
}

export type EnquiryEventKind = 'created' | 'note' | 'status' | 'assigned' | 'unassigned'

export interface EnquiryEvent {
  id: string
  kind: EnquiryEventKind
  actorRole: string | null
  note: string | null
  fromStatus: EnquiryStatus | null
  toStatus: EnquiryStatus | null
  assigneeId: string | null
  createdAt: string
}

export interface EnquiryDetail extends EnquirySummary {
  message: string
  contactPhone: string | null
}

export interface AgentOption {
  userId: string
  fullName: string
  agencyName: string
  baseCity: string | null
}
