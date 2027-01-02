import { Link } from 'react-router-dom'
import { DashboardAlert, DashboardShell } from '@/components/enquiry/DashboardShell'
import { EnquiryCard } from '@/components/enquiry/Cards'
import { RequireRole } from '@/components/auth/RequireRole'
import { EmptyState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/enquiry/Skeleton'
import { fetchEnquiries } from '@/lib/enquiries'
import { useAsyncData } from '@/lib/useAsyncData'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

const POLL_MS = 20_000

function ParentDashboard() {
  useDocumentTitle('Your enquiries')
  const { data, error, loading, lastLoadedAt, reload } = useAsyncData(
    'parent-enquiries',
    fetchEnquiries,
    { pollMs: POLL_MS },
  )

  const enquiries = data ?? []

  return (
    <DashboardShell
      eyebrow="Parent dashboard"
      title="Your enquiries"
      intro="Every enquiry you have sent, and where it stands. This page checks for updates every 20 seconds while it is open."
      lastLoadedAt={lastLoadedAt}
      onRefresh={reload}
      refreshing={loading && enquiries.length > 0}
    >
      {error ? (
        <DashboardAlert title="We could not load your enquiries" onRetry={reload}>
          {error}
        </DashboardAlert>
      ) : null}

      {loading && enquiries.length === 0 ? <Skeleton rows={3} /> : null}

      {!loading && !error && enquiries.length === 0 ? (
        <EmptyState
          title="No enquiries yet"
          description="Find a school and send your first enquiry. It takes about a minute, and the school sees your name and how to reach you."
          action={
            <Button asChild variant="primary">
              <Link to="/schools">Find a school</Link>
            </Button>
          }
        />
      ) : null}

      {enquiries.length > 0 ? (
        // eslint-disable-next-line jsx-a11y/no-redundant-roles -- Tailwind's preflight removes list-style, and Safari then drops list semantics, so this role restores them for VoiceOver
        <ul role="list" className="space-y-4">
          {enquiries.map((enquiry) => (
            <li key={enquiry.id}>
              <EnquiryCard
                enquiry={enquiry}
                detailHref={`/app/parent/enquiries/${enquiry.id}`}
              />
            </li>
          ))}
        </ul>
      ) : null}

      <p className="mt-8 text-xs leading-relaxed text-muted">
        These enquiries are stored in the project's database, and only your
        account, the school you wrote to, and this project's administrator can read them.
      </p>
    </DashboardShell>
  )
}

export function ParentDashboardPage() {
  return (
    <RequireRole roles={['parent']}>
      <ParentDashboard />
    </RequireRole>
  )
}
