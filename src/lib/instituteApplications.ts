import { supabase } from '@/lib/supabase'
import { describeQueryError } from '@/lib/queryErrors'
import { validateEmail } from '@/lib/authMessages'

/**
 * Institute registration: a school office asking to be listed, or asking to take
 * over a listing that is already on the site.
 *
 * Everything a school sends lives in `institute_applications` (0007). Approval
 * does not create an account or a listing — see docs/institute-registration.md
 * for why, and for the two SQL steps that finish the job.
 */

export const LISTING_INTERESTS = [
  { value: 'claim', label: 'One of the listings on this site is ours' },
  { value: 'new', label: 'Our institute is not on the site yet' },
] as const

export type ListingInterest = (typeof LISTING_INTERESTS)[number]['value']

export const CONTACT_ROLES = [
  { value: 'Principal', label: 'Principal / Head' },
  { value: 'Administrator', label: 'Administrator / Registrar' },
  { value: 'Admissions', label: 'Admissions office' },
  { value: 'Management', label: 'Management / Trust' },
  { value: 'Other', label: 'Something else' },
] as const

export const APPLICATION_STATUSES = ['new', 'reviewing', 'approved', 'declined'] as const
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

export const STATUS_META: Record<
  ApplicationStatus,
  { label: string; tone: 'outline' | 'soft' | 'gold' | 'navy'; help: string }
> = {
  new: { label: 'New', tone: 'gold', help: 'Waiting for an administrator to pick it up.' },
  reviewing: { label: 'In review', tone: 'outline', help: 'An administrator is checking the details.' },
  approved: { label: 'Approved', tone: 'soft', help: 'The listing and the account are being set up by hand.' },
  declined: { label: 'Declined', tone: 'navy', help: 'This request was not taken forward.' },
}

export interface InstituteApplicationDraft {
  instituteName: string
  city: string
  state: string
  website: string
  contactName: string
  contactRole: string
  contactEmail: string
  contactPhone: string
  interest: ListingInterest
  claimedSlug: string
  message: string
}

export interface InstituteApplication extends Omit<InstituteApplicationDraft, 'interest'> {
  id: string
  interest: ListingInterest
  status: ApplicationStatus
  reviewNote: string
  createdAt: string
}

export const EMPTY_DRAFT: InstituteApplicationDraft = {
  instituteName: '',
  city: '',
  state: '',
  website: '',
  contactName: '',
  contactRole: '',
  contactEmail: '',
  contactPhone: '',
  interest: 'new',
  claimedSlug: '',
  message: '',
}

export const MAX_MESSAGE_LENGTH = 2000

/**
 * The same rules the table enforces, in language a person can act on. Pure, so
 * every branch is testable without a database.
 */
export function validateInstituteApplication(
  draft: InstituteApplicationDraft,
): Record<string, string | null> {
  const trimmed = (value: string) => value.trim()

  const website = trimmed(draft.website)
  const phone = trimmed(draft.contactPhone)
  const slug = trimmed(draft.claimedSlug)

  return {
    instituteName: trimmed(draft.instituteName).length >= 2 ? null : 'Enter the institute’s name.',
    city: trimmed(draft.city).length >= 2 ? null : 'Enter the city the campus is in.',
    state: trimmed(draft.state).length >= 2 ? null : 'Enter the state.',
    website:
      !website || (/^https?:\/\/\S+$/i.test(website) && !/\s/.test(website))
        ? null
        : 'Use a full address starting with https:// — or leave it blank.',
    contactName: trimmed(draft.contactName).length >= 2 ? null : 'Enter your name.',
    contactRole: trimmed(draft.contactRole).length >= 2 ? null : 'Say which role you are writing from.',
    contactEmail: validateEmail(draft.contactEmail),
    contactPhone:
      !phone || (phone.replace(/[^\d]/g, '').length >= 6 && phone.replace(/[^\d]/g, '').length <= 15)
        ? null
        : 'Use the number we can reach you on, digits and spaces only — or leave it blank.',
    interest: draft.interest === 'claim' || draft.interest === 'new' ? null : 'Choose one of the two.',
    claimedSlug:
      draft.interest === 'claim' && slug.length < 2
        ? 'Which listing is yours? A school name is enough.'
        : null,
    message:
      trimmed(draft.message).length <= MAX_MESSAGE_LENGTH
        ? null
        : `Keep this under ${MAX_MESSAGE_LENGTH} characters.`,
  }
}

export function hasErrors(errors: Record<string, string | null>): boolean {
  return Object.values(errors).some(Boolean)
}

export function isApplicationStatus(value: unknown): value is ApplicationStatus {
  return typeof value === 'string' && (APPLICATION_STATUSES as readonly string[]).includes(value)
}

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

function mapApplication(row: Record<string, unknown>): InstituteApplication {
  return {
    id: asString(row.id),
    instituteName: asString(row.institute_name),
    city: asString(row.city),
    state: asString(row.state),
    website: asString(row.website),
    contactName: asString(row.contact_name),
    contactRole: asString(row.contact_role),
    contactEmail: asString(row.contact_email),
    contactPhone: asString(row.contact_phone),
    interest: row.listing_interest === 'claim' ? 'claim' : 'new',
    claimedSlug: asString(row.claimed_slug),
    message: asString(row.message),
    status: isApplicationStatus(row.status) ? row.status : 'new',
    reviewNote: asString(row.review_note),
    createdAt: asString(row.created_at),
  }
}

const COLUMNS =
  'id, institute_name, city, state, website, contact_name, contact_role, contact_email, contact_phone, listing_interest, claimed_slug, message, status, review_note, created_at'

/** The signed-in account files the request; `submitted_by` is checked by the policy. */
export async function submitInstituteApplication(draft: InstituteApplicationDraft): Promise<string> {
  const database = client()
  const { data: session } = await database.auth.getUser()
  const userId = session.user?.id
  if (!userId) throw new Error('Sign in again — your session has expired.')

  const { data, error } = await database
    .from('institute_applications')
    .insert({
      institute_name: draft.instituteName.trim(),
      city: draft.city.trim(),
      state: draft.state.trim(),
      website: draft.website.trim() || null,
      contact_name: draft.contactName.trim(),
      contact_role: draft.contactRole.trim(),
      contact_email: draft.contactEmail.trim(),
      contact_phone: draft.contactPhone.trim() || null,
      listing_interest: draft.interest,
      claimed_slug: draft.interest === 'claim' ? draft.claimedSlug.trim() : null,
      message: draft.message.trim() || null,
      submitted_by: userId,
    })
    .select('id')
    .single()

  if (error) fail(error)
  const id = asString((data as Record<string, unknown> | null)?.id)
  if (!id) throw new Error('The request was saved but the response was unclear. Reload this page.')
  return id
}

/** RLS decides the scope: your own rows as a school or parent, every row as an admin. */
export async function fetchInstituteApplications(): Promise<InstituteApplication[]> {
  const { data, error } = await client()
    .from('institute_applications')
    .select(COLUMNS)
    .order('created_at', { ascending: false })

  if (error) fail(error)
  return ((data ?? []) as Record<string, unknown>[]).map(mapApplication)
}

/** Admin only; the update policy refuses anybody else. */
export async function reviewInstituteApplication(
  id: string,
  decision: { status: ApplicationStatus; note?: string },
): Promise<void> {
  const database = client()
  const { data: session } = await database.auth.getUser()
  const userId = session.user?.id
  if (!userId) throw new Error('Sign in again — your session has expired.')

  const { error } = await database
    .from('institute_applications')
    .update({
      status: decision.status,
      review_note: decision.note?.trim() ? decision.note.trim() : null,
      reviewed_by: userId,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', id)

  if (error) fail(error)
}
