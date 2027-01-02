import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { RequireRole } from '@/components/auth/RequireRole'
import { DashboardAlert, DashboardShell } from '@/components/enquiry/DashboardShell'
import { AgentPicker, NoteForm, StatusActions } from '@/components/enquiry/Actions'
import { Skeleton } from '@/components/enquiry/Skeleton'
import { StatusChip } from '@/components/enquiry/StatusChip'
import { Timeline } from '@/components/enquiry/Timeline'
import { Button } from '@/components/ui/button'
import {
  addNote,
  assignAgent,
  changeStatus,
  fetchAgents,
  fetchEnquiryDetail,
  fetchEnquiryEvents,
} from '@/lib/enquiries'
import { useAuth } from '@/lib/auth'
import { formatDateTime } from '@/lib/dates'
import { classLabel } from '@/lib/format'
import { roleHome } from '@/lib/roleRoutes'
import { useAsyncData } from '@/lib/useAsyncData'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import type { EnquiryStatus } from '@/types/enquiry'

const POLL_MS = 20_000

function LeadDetail() {
  useDocumentTitle('Enquiry')
  const { id = '' } = useParams()
  const { profile } = useAuth()

  const [busy, setBusy] = useState<'status' | 'agent' | 'note' | null>(null)
  const [statusError, setStatusError] = useState<string | null>(null)
  const [agentError, setAgentError] = useState<string | null>(null)
  const [noteError, setNoteError] = useState<string | null>(null)
  const [noteSaved, setNoteSaved] = useState(false)

  const detail = useAsyncData(`lead:${id}`, () => fetchEnquiryDetail(id), { pollMs: POLL_MS })
  const events = useAsyncData(`lead-events:${id}`, () => fetchEnquiryEvents(id), { pollMs: POLL_MS })

  const canAssign = profile?.role === 'school' || profile?.role === 'admin'
  const agents = useAsyncData('active-agents', () => (canAssign ? fetchAgents() : Promise.resolve([])), {
    pollMs: 0,
  })

  const lead = detail.data

  function refreshAll() {
    detail.reload()
    events.reload()
  }

  async function move(next: EnquiryStatus) {
    setBusy('status')
    setStatusError(null)
    try {
      await changeStatus(id, next)
      refreshAll()
    } catch (error) {
      setStatusError(error instanceof Error ? error.message : 'That change was refused.')
    } finally {
      setBusy(null)
    }
  }

  async function assign(agentId: string | null) {
    setBusy('agent')
    setAgentError(null)
    try {
      await assignAgent(id, agentId)
      refreshAll()
    } catch (error) {
      setAgentError(error instanceof Error ? error.message : 'That assignment was refused.')
    } finally {
      setBusy(null)
    }
  }

  async function note(text: string) {
    setBusy('note')
    setNoteError(null)
    setNoteSaved(false)
    try {
      await addNote(id, text)
      setNoteSaved(true)
      events.reload()
      detail.reload()
    } catch (error) {
      setNoteError(error instanceof Error ? error.message : 'That note was not saved.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <DashboardShell
      eyebrow={profile?.role === 'agent' ? 'Agent dashboard' : 'Lead'}
      title={lead ? (lead.studentName || 'Enquiry') : 'Enquiry'}
      intro={
        lead
          ? `${lead.schoolName} · ${classLabel(lead.studentGrade)} · sent ${formatDateTime(lead.createdAt)}`
          : 'Loading this enquiry.'
      }
      lastLoadedAt={detail.lastLoadedAt}
      onRefresh={refreshAll}
      refreshing={detail.loading && Boolean(lead)}
    >
      <div className="mb-6">
        <Link
          to={roleHome(profile?.role)}
          className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-navy underline decoration-sand-deep underline-offset-4 hover:decoration-forest"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to the board
        </Link>
      </div>

      {detail.error ? (
        <DashboardAlert title="We could not open this enquiry" onRetry={detail.reload}>
          {detail.error}
        </DashboardAlert>
      ) : null}

      {detail.loading && !lead ? <Skeleton rows={2} /> : null}

      {!detail.loading && !detail.error && !lead ? (
        <div className="border border-dashed border-sand-deep bg-white/60 px-6 py-10">
          <h2 className="display-3">Not available to this account</h2>
          <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-muted">
            This enquiry is not for your school, and it is not assigned to you. The database returns
            nothing rather than a redacted row, so there is nothing here to leak.
          </p>
          <Button asChild variant="outline" className="mt-5">
            <Link to={roleHome(profile?.role)}>Back to your dashboard</Link>
          </Button>
        </div>
      ) : null}

      {lead ? (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0 space-y-6">
            <section className="border border-sand bg-white px-5 py-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="display-3">Move this lead</h2>
                <StatusChip status={lead.status} />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Status only moves forward. Each change is written to the timeline with your role on it.
              </p>
              <div className="mt-4">
                <StatusActions
                  status={lead.status}
                  busy={busy === 'status'}
                  onMove={(next) => void move(next)}
                />
              </div>
              {statusError ? (
                <p role="alert" className="mt-3 text-sm font-medium text-red-700">
                  {statusError}
                </p>
              ) : null}
            </section>

            <section className="border border-sand bg-white px-5 py-5">
              <h2 className="display-3">Timeline</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Notes here are internal. The family sees status changes and assignments only.
              </p>
              <div className="mt-5">
                {events.error ? (
                  <DashboardAlert title="The timeline did not load" onRetry={events.reload}>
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

          <aside className="space-y-6">
            <section className="border border-sand bg-white px-5 py-5">
              <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-navy">
                The family
              </h2>
              <dl className="mt-3 space-y-2.5 text-sm">
                <div>
                  <dt className="text-xs text-muted">Parent</dt>
                  <dd className="font-medium text-ink">{lead.parentName || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Child</dt>
                  <dd className="font-medium text-ink">
                    {lead.studentName || '—'} · {classLabel(lead.studentGrade)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Email</dt>
                  <dd className="break-all font-medium text-ink">{lead.contactEmail}</dd>
                </div>
                {lead.contactPhone ? (
                  <div>
                    <dt className="text-xs text-muted">Phone</dt>
                    <dd className="font-medium text-ink">{lead.contactPhone}</dd>
                  </div>
                ) : null}
              </dl>
              <p className="mt-4 whitespace-pre-line border-t border-sand pt-4 text-sm leading-relaxed text-muted">
                {lead.message}
              </p>
            </section>

            {canAssign ? (
              <section className="border border-sand bg-white px-5 py-5">
                <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-navy">
                  Assignment
                </h2>
                <div className="mt-3">
                  <AgentPicker
                    agents={agents.data ?? []}
                    currentAgentId={lead.assignedAgentId}
                    busy={busy === 'agent'}
                    onAssign={(agentId) => void assign(agentId)}
                    error={agentError}
                  />
                </div>
              </section>
            ) : (
              <section className="border border-sand bg-ivory-deep px-5 py-5">
                <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-navy">
                  Assignment
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {lead.assignedAgentName
                    ? `Assigned to ${lead.assignedAgentName}.`
                    : 'Not assigned to an agent.'}{' '}
                  Only the school office or an administrator can change this.
                </p>
              </section>
            )}

            <section className="border border-sand bg-white px-5 py-5">
              <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-navy">
                Add a note
              </h2>
              <div className="mt-3">
                <NoteForm
                  busy={busy === 'note'}
                  onAdd={(text) => void note(text)}
                  error={noteError}
                  participant={profile?.role === 'agent' ? 'agent' : profile?.role === 'admin' ? 'admin' : 'school'}
                />
              </div>
              {noteSaved ? (
                <p role="status" className="mt-2 text-xs text-forest-deep">
                  Note saved to the timeline.
                </p>
              ) : null}
            </section>
          </aside>
        </div>
      ) : null}
    </DashboardShell>
  )
}

export function LeadDetailPage() {
  return (
    <RequireRole roles={['school', 'agent', 'admin']}>
      <LeadDetail />
    </RequireRole>
  )
}
