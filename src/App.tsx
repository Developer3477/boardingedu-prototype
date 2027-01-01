import { lazy } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { SiteLayout } from '@/components/layout/SiteLayout'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary'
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

/**
 * HashRouter is deliberate: GitHub Pages serves static files with no rewrite
 * rules, so path-based routes would 404 on refresh. It is also why Supabase Auth
 * must use the PKCE flow, which puts its callback in the query string rather
 * than the URL fragment that the router owns.
 */
export function App() {
  return (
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
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </ErrorBoundary>
      </CompareProvider>
    </HashRouter>
  )
}
