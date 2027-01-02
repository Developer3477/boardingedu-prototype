import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import { Route, Routes } from 'react-router-dom'
import { SiteLayout } from '@/components/layout/SiteLayout'
import { AuthProvider } from '@/lib/auth'
import { CompareProvider } from '@/lib/useCompare'
import {
  AboutPage,
  ComparePage,
  HomePage,
  NotFoundPage,
  QuizPage,
  SchoolProfilePage,
  SchoolsPage,
} from '@/prerender/pages'
import { headTags, metaForPath } from '@/lib/seo'
import { SCHOOLS } from '@/data/schools'

/** The public routes that are published as real HTML files. */
export const PUBLIC_ROUTES: string[] = [
  '/',
  '/schools',
  ...SCHOOLS.map((school) => `/schools/${school.slug}`),
  '/quiz',
  '/compare',
  '/about',
]

/**
 * Server-side snapshot of the public pages, used only by scripts/prerender.mjs.
 *
 * The same components render here as in the browser — no duplicated markup to
 * drift. Pages are imported eagerly rather than through `lazy()`, because a
 * Suspense fallback is not something to publish as HTML.
 */
export function renderRoute(path: string): { html: string; head: string; title: string } {
  const html = renderToString(
    <AuthProvider>
      <StaticRouter location={path}>
        <CompareProvider>
          <Routes>
            <Route element={<SiteLayout />}>
              <Route index element={<HomePage />} />
              <Route path="schools" element={<SchoolsPage />} />
              <Route path="schools/:slug" element={<SchoolProfilePage />} />
              <Route path="quiz" element={<QuizPage />} />
              <Route path="compare" element={<ComparePage />} />
              <Route path="about" element={<AboutPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </CompareProvider>
      </StaticRouter>
    </AuthProvider>,
  )

  const meta = metaForPath(path)
  return { html, head: headTags(meta), title: meta.title }
}
