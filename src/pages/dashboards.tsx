import { useState } from 'react'
import { Link } from 'react-router-dom'
import { RequireRole } from '@/components/auth/RequireRole'
import { DashboardAlert, DashboardShell } from '@/components/enquiry/DashboardShell'
import { LeadBoard } from '@/components/enquiry/LeadBoard'
import { SearchField } from '@/components/enquiry/Actions'
import { Skeleton } from '@/components/enquiry/Skeleton'
import { EmptyState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { fetchEnquiries, fetchStatusCounts, changeStatus } from '@/lib/enquiries'
import { useAsyncData } from '@/lib/useAsyncData'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { STATUS_META, type EnquiryStatus } from '@/types/enquiry'

const POLL_MS = 20_000

const COPY: Record<
  'school' | 'agent' | 'admin',
  { eyebrow: string; title: string; intro: string; empty: string }
> = {
  school: {
    eyebrow: 'School dashboard',
    title: 'Your lead board',
    intro:
      'Every enquiry for your school, in workflow order. Move a lead on, assign an agent, or open it to read the family’s message and add a note.',
    empty: 'No enquiries yet. Families send them from a school profile once they are signed in.',
  },
  agent: {
    eyebrow: 'Agent dashboard',
    title: 'Your assigned leads',
    intro:
      'The enquiries a school has assigned to you. You can move the status and add notes; only the school or an administrator can reassign a lead.',
    empty: 'No leads assigned to you yet. A school office assigns leads from their board.',
  },
  admin: {
    eyebrow: 'Administrator',
    title: 'Every enquiry',
    intro:
      'All enquiries across every school, with the whole board in workflow order. You can move status, assign any active agent, and read every note.',
    empty: 'No enquiries in the database yet.',
  },
}

function Board({ variant }: { variant: 'school' | 'agent' | 'admin' }) {
  useDocumentTitle(COPY[variant].title)
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const board = useAsyncData(
    `${variant}-board:${search.trim()}`,
    () => fetchEnquiries({ search }),
    { pollMs: POLL_MS },
  )
  const counts = useAsyncData(`${variant}-counts`, fetchStatusCounts, { pollMs: POLL_MS })

  const enquiries = board.data ?? []

  async function advance(id: string, next: EnquiryStatus) {
    setBusyId(id)
    setActionError(null)
    try {
      await changeStatus(id, next)
      board.reload()
      counts.reload()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'That change did not go through.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <DashboardShell
      eyebrow={COPY[variant].eyebrow}
      title={COPY[variant].title}
      intro={COPY[variant].intro}
      lastLoadedAt={board.lastLoadedAt}
      onRefresh={() => {
        board.reload()
        counts.reload()
      }}
      refreshing={board.loading && enquiries.length > 0}
      counts={counts.data}
    >
      {variant === 'admin' ? (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-sand bg-ivory-deep px-4 py-3">
          <p className="text-sm leading-relaxed text-muted">
            Institutes asking to be listed wait on their own queue — a decision there does not create
            an account.
          </p>
          <Button asChild variant="outline" size="sm">
            <Link to="/app/admin/institutes">Institute requests</Link>
          </Button>
        </div>
      ) : null}

      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <SearchField
          value={search}
          onChange={setSearch}
          label="Search enquiries by child or school"
          placeholder="Search a child or school name"
        />
        {search.trim() ? (
          <Button variant="ghost" size="sm" onClick={() => setSearch('')}>
            Clear search
          </Button>
        ) : null}
      </div>

      {board.error ? (
        <DashboardAlert title="We could not load the board" onRetry={board.reload}>
          {board.error}
        </DashboardAlert>
      ) : null}

      {actionError ? (
        <div className="mb-5">
          <DashboardAlert title="That change was refused">{actionError}</DashboardAlert>
        </div>
      ) : null}

      {board.loading && enquiries.length === 0 ? <Skeleton rows={3} /> : null}

      {!board.loading && !board.error && enquiries.length === 0 ? (
        <EmptyState
          title={search.trim() ? 'Nothing matches that search' : 'The board is empty'}
          description={
            search.trim()
              ? `No enquiry matches “${search.trim()}”. Clear the search to see the whole board.`
              : COPY[variant].empty
          }
          action={
            search.trim() ? (
              <Button variant="outline" onClick={() => setSearch('')}>
                Clear the search
              </Button>
            ) : (
              <Button asChild variant="outline">
                <Link to="/schools">See the directory</Link>
              </Button>
            )
          }
        />
      ) : null}

      {enquiries.length > 0 ? (
        <LeadBoard
          enquiries={enquiries}
          detailHref={(id) => `/app/leads/${id}`}
          busyId={busyId}
          onAdvance={advance}
        />
      ) : null}

      <p className="mt-8 text-xs leading-relaxed text-muted">
        Columns run {STATUS_META.new.label} → {STATUS_META.contacted.label} →{' '}
        {STATUS_META.visit_scheduled.label} → {STATUS_META.offer.label} → {STATUS_META.closed.label}.
        Status only moves forward; the database refuses anything else, so a stale tab cannot undo
        someone else’s work.
      </p>
    </DashboardShell>
  )
}

export function SchoolDashboardPage() {
  return (
    <RequireRole roles={['school']}>
      <Board variant="school" />
    </RequireRole>
  )
}

export function AgentDashboardPage() {
  return (
    <RequireRole roles={['agent']}>
      <Board variant="agent" />
    </RequireRole>
  )
}

export function AdminDashboardPage() {
  return (
    <RequireRole roles={['admin']}>
      <Board variant="admin" />
    </RequireRole>
  )
}
