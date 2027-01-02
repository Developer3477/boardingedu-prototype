import { supabase } from '@/lib/supabase'
import { describeQueryError } from '@/lib/queryErrors'
import {
  isEnquiryStatus,
  type AgentOption,
  type EnquiryDetail,
  type EnquiryEvent,
  type EnquiryEventKind,
  type EnquiryStatus,
  type EnquirySummary,
} from '@/types/enquiry'

/**
 * Every database call the dashboards make, in one file, so the pages stay
 * presentational. Each function throws an Error with a sentence worth reading —
 * pages catch it and render it in an alert rather than inventing their own copy.
 */
function client() {
  if (!supabase) {
    throw new Error('Accounts are not configured in this build, so there is no database to talk to.')
  }
  return supabase
}

function fail(error: unknown): never {
  throw new Error(describeQueryError(error))
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function mapSummary(row: Record<string, unknown>): EnquirySummary {
  return {
    id: asString(row.id),
    schoolId: asString(row.school_id),
    schoolName: asString(row.school_name),
    schoolSlug: asString(row.school_slug),
    studentName: asString(row.student_name),
    studentGrade: Number(row.student_grade ?? 0),
    status: isEnquiryStatus(row.status) ? row.status : 'new',
    assignedAgentId: typeof row.assigned_agent_id === 'string' ? row.assigned_agent_id : null,
    assignedAgentName:
      typeof row.assigned_agent_name === 'string' && row.assigned_agent_name
        ? row.assigned_agent_name
        : null,
    parentName: asString(row.parent_name),
    contactEmail: asString(row.contact_email),
    createdAt: asString(row.created_at),
    updatedAt: asString(row.updated_at),
  }
}

function mapEvent(row: Record<string, unknown>): EnquiryEvent {
  const kind = asString(row.kind, 'note') as EnquiryEventKind
  return {
    id: asString(row.id),
    kind,
    actorRole: typeof row.actor_role === 'string' ? row.actor_role : null,
    note: typeof row.note === 'string' ? row.note : null,
    fromStatus: isEnquiryStatus(row.from_status) ? row.from_status : null,
    toStatus: isEnquiryStatus(row.to_status) ? row.to_status : null,
    assigneeId: typeof row.assignee_id === 'string' ? row.assignee_id : null,
    createdAt: asString(row.created_at),
  }
}

export interface EnquiryFilters {
  status?: EnquiryStatus | null
  schoolId?: string | null
  search?: string | null
}

export async function fetchEnquiries(filters: EnquiryFilters = {}): Promise<EnquirySummary[]> {
  const { data, error } = await client().rpc('list_enquiries', {
    p_status: filters.status ?? null,
    p_school_id: filters.schoolId ?? null,
    p_search: filters.search?.trim() ? filters.search.trim() : null,
  })

  if (error) fail(error)
  return ((data ?? []) as Record<string, unknown>[]).map(mapSummary)
}

export async function fetchStatusCounts(): Promise<Record<string, number>> {
  const { data, error } = await client().rpc('enquiry_status_counts')
  if (error) fail(error)

  const counts: Record<string, number> = {}
  for (const row of (data ?? []) as Record<string, unknown>[]) {
    const status = asString(row.status)
    if (status) counts[status] = Number(row.total ?? 0)
  }
  return counts
}

export async function fetchEnquiryDetail(id: string): Promise<EnquiryDetail | null> {
  const { data, error } = await client().rpc('get_enquiry_detail', { p_enquiry_id: id })
  if (error) fail(error)

  const rows = (data ?? []) as Record<string, unknown>[]
  const row = rows[0]
  // No row means "not yours" as much as "not there" — the RPC filters by access.
  if (!row) return null

  return {
    ...mapSummary({
      ...row,
      school_name: row.school_name,
      school_slug: '',
    }),
    message: asString(row.message),
    contactPhone: typeof row.contact_phone === 'string' ? row.contact_phone : null,
  }
}

export async function fetchEnquiryEvents(enquiryId: string): Promise<EnquiryEvent[]> {
  const { data, error } = await client()
    .from('enquiry_events')
    .select('id, kind, actor_role, note, from_status, to_status, assignee_id, created_at')
    .eq('enquiry_id', enquiryId)
    .order('created_at', { ascending: true })

  if (error) fail(error)
  return ((data ?? []) as Record<string, unknown>[]).map(mapEvent)
}

export async function fetchAgents(search?: string): Promise<AgentOption[]> {
  const { data, error } = await client().rpc('list_active_agents', {
    p_search: search?.trim() ? search.trim() : null,
  })
  if (error) fail(error)
  return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
    userId: asString(row.user_id),
    fullName: asString(row.full_name),
    agencyName: asString(row.agency_name),
    baseCity: typeof row.base_city === 'string' ? row.base_city : null,
  }))
}

export interface NewEnquiry {
  schoolId: string
  studentName: string
  studentGrade: number
  message: string
  contactEmail: string
  contactPhone: string | null
}

export async function createEnquiry(input: NewEnquiry): Promise<string> {
  const database = client()
  const { data: session } = await database.auth.getUser()
  const userId = session.user?.id
  if (!userId) throw new Error('Sign in again — your session has expired.')

  const { data, error } = await database
    .from('enquiries')
    .insert({
      school_id: input.schoolId,
      parent_id: userId,
      student_name: input.studentName,
      student_grade: input.studentGrade,
      message: input.message,
      contact_email: input.contactEmail,
      contact_phone: input.contactPhone,
    })
    .select('id')
    .single()

  if (error) fail(error)
  const id = asString((data as Record<string, unknown> | null)?.id)
  if (!id) throw new Error('The enquiry was saved but the response was unclear. Check your dashboard.')
  return id
}

export async function lookupSchoolId(slug: string): Promise<string | null> {
  const { data, error } = await client()
    .from('schools')
    .select('id')
    .eq('slug', slug)
    .maybeSingle()

  if (error) fail(error)
  return typeof (data as Record<string, unknown> | null)?.id === 'string'
    ? ((data as Record<string, unknown>).id as string)
    : null
}

export async function changeStatus(
  enquiryId: string,
  status: EnquiryStatus,
  note?: string,
): Promise<void> {
  const { error } = await client().rpc('set_enquiry_status', {
    p_enquiry_id: enquiryId,
    p_status: status,
    p_note: note?.trim() ? note.trim() : null,
  })
  if (error) fail(error)
}

export async function assignAgent(enquiryId: string, agentId: string | null): Promise<void> {
  const { error } = await client().rpc('assign_enquiry', {
    p_enquiry_id: enquiryId,
    p_agent_id: agentId,
  })
  if (error) fail(error)
}

export async function addNote(enquiryId: string, note: string): Promise<void> {
  const trimmed = note.trim()
  if (!trimmed) throw new Error('Write something first.')

  const { error } = await client()
    .from('enquiry_events')
    .insert({ enquiry_id: enquiryId, note: trimmed })

  if (error) fail(error)
}
