import { Suspense, useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { PageMeta } from '@/components/layout/PageMeta'
import { PageLoading } from '@/components/states'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { CompareBar } from '@/components/CompareBar'
import { OpeningSequence } from '@/components/motion/OpeningSequence'
import { PageTransition, ScrollProgress } from '@/components/motion/PageTransition'
import { useCompare } from '@/lib/useCompare'
import { cn } from '@/lib/utils'

/** Scrolls to the top on route change, but not when only filters change. */
function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [pathname])

  return null
}

/**
 * The goo filter for effect 17, defined once for the whole document.
 *
 * Only surfaces that ask for `.gooey` reference it, and that class is declared
 * inside a `min-width: 1024px` media query, so a phone never runs the filter.
 * It is zero-size, aria-hidden and non-interactive.
 */
function GooFilter() {
  return (
    <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute size-0">
      <defs>
        <filter id="be-goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation="14" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
            result="goo"
          />
          <feBlend in="SourceGraphic" in2="goo" />
        </filter>
      </defs>
    </svg>
  )
}

function DemoStrip() {
  return (
    <div className="on-dark bg-navy-deep text-ivory">
      <div className="wrap flex flex-wrap items-center justify-center gap-x-2 gap-y-1 py-2 text-center text-[0.75rem] leading-5">
        <span className="inline-flex size-1.5 rounded-full bg-gold" aria-hidden="true" />
        <span className="text-mist">
          Every school, fee and date is fictional sample data.
        </span>
        <Link
          to="/about"
          className="rounded-sm font-medium text-ivory underline decoration-ivory/40 underline-offset-2 hover:decoration-gold"
        >
          Why
        </Link>
      </div>
    </div>
  )
}

export function SiteLayout() {
  const { slugs } = useCompare()
  const { pathname } = useLocation()
  const compareBarVisible = slugs.length > 0 && pathname !== '/compare'

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only rounded-sm bg-navy px-4 py-2 font-heading text-sm font-semibold text-ivory focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50"
      >
        Skip to content
      </a>
      <PageMeta />
      <ScrollToTop />
      <ScrollProgress />
      {/* Once per session, on the landing page only, and never with reduced motion. */}
      {pathname === '/' ? <OpeningSequence /> : null}
      <DemoStrip />
      <GooFilter />
      <SiteHeader />
      {/* The compare bar is fixed, so the page reserves its height *and* its
          safe-area inset; otherwise the last row of content stays under it. */}
      <main
        id="main"
        tabIndex={-1}
        className={cn(
          'flex-1 focus:outline-none',
          compareBarVisible && 'pb-[calc(6rem+var(--safe-bottom))]',
        )}
      >
        <Suspense fallback={<PageLoading />}>
          <PageTransition>
            <Outlet />
          </PageTransition>
        </Suspense>
      </main>
      <CompareBar />
      <SiteFooter />
    </div>
  )
}
