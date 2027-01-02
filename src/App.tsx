import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { SiteLayout } from '@/components/layout/SiteLayout'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { AuthProvider } from '@/lib/auth'
import { ThemeProvider } from '@/lib/useTheme'
import { CompareProvider } from '@/lib/useCompare'
import { BASE_PATH } from '@/lib/constants'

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
const QuizPage = lazy(() =>
  import('@/pages/QuizPage').then((module) => ({ default: module.QuizPage })),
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
const EnquiryPage = lazy(() =>
  import('@/pages/EnquiryPage').then((module) => ({ default: module.EnquiryPage })),
)
const ParentDashboardPage = lazy(() =>
  import('@/pages/ParentDashboardPage').then((module) => ({ default: module.ParentDashboardPage })),
)
const ParentEnquiryPage = lazy(() =>
  import('@/pages/ParentEnquiryPage').then((module) => ({ default: module.ParentEnquiryPage })),
)
const LeadDetailPage = lazy(() =>
  import('@/pages/LeadDetailPage').then((module) => ({ default: module.LeadDetailPage })),
)
// The three board dashboards share one component; each is a thin role gate.
const dashboards = () => import('@/pages/dashboards')
const SchoolDashboardPage = lazy(() =>
  dashboards().then((module) => ({ default: module.SchoolDashboardPage })),
)
const AgentDashboardPage = lazy(() =>
  dashboards().then((module) => ({ default: module.AgentDashboardPage })),
)
const AdminDashboardPage = lazy(() =>
  dashboards().then((module) => ({ default: module.AdminDashboardPage })),
)
const InstituteRequestsPage = lazy(() =>
  import('@/pages/InstituteRequestsPage').then((module) => ({
    default: module.InstituteRequestsPage,
  })),
)
const InstituteRegisterPage = lazy(() =>
  import('@/pages/InstituteRegisterPage').then((module) => ({
    default: module.InstituteRegisterPage,
  })),
)

/**
 * Path-based routing, with the deploy base as the router's basename so the same
 * build works at a domain root (Vercel) and under a repo sub-path (GitHub Pages).
 *
 * Deep links work because the build ships prerendered HTML for every public
 * route plus a 404.html copy of the shell, and Vercel rewrites unknown paths to
 * index.html. Supabase Auth still uses PKCE: its callback arrives as a ?code=
 * query string, which no router owns.
 */
const routerBasename = BASE_PATH === '/' ? undefined : BASE_PATH.replace(/\/$/, '')
export function App() {
  return (
    <ThemeProvider>
    <AuthProvider>
      <BrowserRouter basename={routerBasename}>
        <CompareProvider>
          <ErrorBoundary>
            <Routes>
              <Route element={<SiteLayout />}>
                <Route index element={<HomePage />} />
                <Route path="schools" element={<SchoolsPage />} />
                <Route path="schools/:slug" element={<SchoolProfilePage />} />
                <Route path="quiz" element={<QuizPage />} />
                <Route path="compare" element={<ComparePage />} />
                <Route path="about" element={<AboutPage />} />
                <Route path="register-institute" element={<InstituteRegisterPage />} />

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
                <Route path="app/parent" element={<ParentDashboardPage />} />
                <Route path="app/parent/enquiries/:id" element={<ParentEnquiryPage />} />
                <Route path="app/school" element={<SchoolDashboardPage />} />
                <Route path="app/agent" element={<AgentDashboardPage />} />
                <Route path="app/admin" element={<AdminDashboardPage />} />
                <Route path="app/admin/institutes" element={<InstituteRequestsPage />} />
                {/* One lead page for school staff, agents and admins: the role gate
                    is inside the page, and the database decides what it returns. */}
                <Route path="app/leads/:id" element={<LeadDetailPage />} />

                <Route path="enquiry/:schoolSlug" element={<EnquiryPage />} />

                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </ErrorBoundary>
        </CompareProvider>
      </BrowserRouter>
    </AuthProvider>
    </ThemeProvider>
  )
}
