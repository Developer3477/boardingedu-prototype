import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { AccountsNotConfigured } from '@/components/auth/AuthCard'
import { Button } from '@/components/ui/button'
import { PageLoading } from '@/components/states'
import { ROLE_LABELS, useAuth, type AppRole } from '@/lib/auth'
import { ROLE_AREA_LABEL, roleHome } from '@/lib/roleRoutes'

/**
 * Gate for a dashboard. Three things can happen and each says so plainly:
 * no configuration, no session (sent to sign in, and back afterwards), or the
 * wrong role — which is a link to the area you *do* have, never a dead end.
 *
 * This is a convenience, not the security boundary: every row is filtered by
 * RLS in the database regardless of what any page chooses to render.
 */
export function RequireRole({ roles, children }: { roles: AppRole[]; children: ReactNode }) {
  const { status, profile, profileError, reloadProfile } = useAuth()
  const location = useLocation()

  if (status === 'disabled') return <AccountsNotConfigured />
  if (status === 'signed-out') {
    return <Navigate to="/signin" replace state={{ from: location.pathname }} />
  }
  // Signed in but the profile row has not arrived yet.
  if (status === 'signed-in' && !profile && !profileError) return <PageLoading />

  if (profileError) {
    return (
      <div className="wrap py-16">
        <div className="mx-auto max-w-xl">
          <h1 className="display-2">We could not check your role</h1>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">{profileError}</p>
          <Button className="mt-6" variant="primary" onClick={reloadProfile}>
            Try again
          </Button>
        </div>
      </div>
    )
  }

  if (!profile) return <PageLoading />

  if (!roles.includes(profile.role)) {
    return (
      <div className="wrap py-16">
        <div className="mx-auto max-w-xl">
          <span className="flex size-11 items-center justify-center rounded-sm bg-gold/15 text-gold-deep">
            <ShieldAlert className="size-5" aria-hidden="true" />
          </span>
          <h1 className="display-2 mt-4">This area is for {roles.map((role) => ROLE_LABELS[role]).join(' and ')}</h1>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
            You are signed in as {ROLE_LABELS[profile.role]}, so your area is {ROLE_AREA_LABEL[profile.role]}.
            The database would refuse this page's data anyway — the permission is not enforced here in the
            browser.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="primary">
              <Link to={roleHome(profile.role)}>Go to my dashboard</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/app">Account details</Link>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
