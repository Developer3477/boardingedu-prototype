import { lazy } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { SiteLayout } from '@/components/layout/SiteLayout'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { AuthProvider } from '@/lib/auth'
import { CompareProvider } from '@/lib/useCompare'

/**
 * Pages are split into their own chunks. That keeps the first paint small and
 * gives the router a genuine loading state while a page chunk arrives.
 */
const HomePage = lazy(() => import('@/pages/HomePage').then((module) => ({ default: module.HomePage })))
const SchoolsPage = lazy(() =>
  import('@/pages/SchoolsPage').then((module) => ({ default: module.SchoolsPage })),
)
const SchoolProfilePage = lazy(() =>
  import('@/pages/SchoolProfilePage').then((module) => ({ default: module.SchoolProfilePage })),
)
const ComparePage = lazy(() =>
  import('@/pages/ComparePage').then((module) => ({ default: module.ComparePage })),
)
const AboutPage = lazy(() =>
  import('@/pages/AboutPage').then((module) => ({ default: module.AboutPage })),
)
const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })),
)
const SignInPage = lazy(() =>
  import('@/pages/SignInPage').then((module) => ({ default: module.SignInPage })),
)
const SignUpPage = lazy(() =>
  import('@/pages/SignUpPage').then((module) => ({ default: module.SignUpPage })),
)
const ForgotPasswordPage = lazy(() =>
  import('@/pages/ForgotPasswordPage').then((module) => ({ default: module.ForgotPasswordPage })),
)
const ResetPasswordPage = lazy(() =>
  import('@/pages/ResetPasswordPage').then((module) => ({ default: module.ResetPasswordPage })),
)
const AccountPage = lazy(() =>
  import('@/pages/AccountPage').then((module) => ({ default: module.AccountPage })),
)

/**
 * HashRouter is deliberate: GitHub Pages serves static files with no rewrite
 * rules, so path-based routes would 404 on refresh. It is also why Supabase Auth
 * must use the PKCE flow, which puts its callback in the query string rather
 * than the URL fragment that the router owns.
 */
export function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <CompareProvider>
          <ErrorBoundary>
            <Routes>
              <Route element={<SiteLayout />}>
                <Route index element={<HomePage />} />
                <Route path="schools" element={<SchoolsPage />} />
                <Route path="schools/:slug" element={<SchoolProfilePage />} />
                <Route path="compare" element={<ComparePage />} />
                <Route path="about" element={<AboutPage />} />

                {/* Accounts. PKCE callback lands on ?code=… with this route after the #. */}
                <Route path="signin" element={<SignInPage />} />
                <Route path="signup" element={<SignUpPage />} />
                <Route path="forgot-password" element={<ForgotPasswordPage />} />
                <Route path="reset-password" element={<ResetPasswordPage />} />
                <Route
                  path="app"
                  element={
                    <ProtectedRoute>
                      <AccountPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </ErrorBoundary>
        </CompareProvider>
      </HashRouter>
    </AuthProvider>
  )
}
