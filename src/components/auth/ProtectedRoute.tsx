import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { PageLoading } from '@/components/states'
import { AccountsNotConfigured } from '@/components/auth/AuthCard'
import { useAuth } from '@/lib/auth'

/**
 * Behind this: pages that need a signed-in user. Nothing is fetched until the
 * session is known, so an unauthenticated visitor never triggers a request that
 * RLS would reject anyway.
 */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'disabled') return <AccountsNotConfigured />
  if (status === 'loading') return <PageLoading />
  if (status === 'signed-out') {
    return <Navigate to="/signin" replace state={{ from: `/${location.pathname.replace(/^\//, '')}` }} />
  }
  return <>{children}</>
}
