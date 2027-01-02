import type { ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'

/** Shared frame for the four account pages: one column, one task per screen. */
export function AuthCard({
  title,
  intro,
  children,
  footer,
}: {
  title: string
  intro: string
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <div className="wrap py-12 sm:py-16">
      <div className="mx-auto w-full max-w-lg">
        <p className="eyebrow">Accounts</p>
        <h1 className="display-2 mt-3">{title}</h1>
        <p className="lede mt-3">{intro}</p>
        <div className="mt-8 border border-sand bg-white px-6 py-7 sm:px-8">{children}</div>
        {footer ? <div className="mt-6 text-[0.9375rem] leading-relaxed text-muted">{footer}</div> : null}
      </div>
    </div>
  )
}

/** Form-level error. `role="alert"` so it is announced as soon as it appears. */
export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="mb-5 flex items-start gap-2.5 border border-red-200 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-900"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-700" aria-hidden="true" />
      <span>{children}</span>
    </div>
  )
}

/** Positive confirmation, e.g. "check your inbox". */
export function FormNotice({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="mb-5 border border-forest/25 bg-forest/5 px-4 py-3 text-sm leading-relaxed text-forest-deep"
    >
      {children}
    </div>
  )
}

/**
 * Shown instead of a form when the build has no Supabase configuration. A dead
 * form would be worse than an honest explanation.
 */
export function AccountsNotConfigured() {
  return (
    <div className="wrap py-12 sm:py-16">
      <div className="mx-auto w-full max-w-xl">
        <p className="eyebrow">Accounts</p>
        <h1 className="display-2 mt-3">Accounts are not switched on in this build</h1>
        <p className="lede mt-3">
          This deployment was built without a Supabase project URL and publishable key, so there is
          nothing to sign in to.
        </p>
        <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted">
          The rest of the site is unaffected: the directory, filters, school profiles and comparison
          all run from the demo dataset that ships with the app. To switch accounts on, set{' '}
          <code className="rounded bg-ivory-deep px-1.5 py-0.5 text-[0.8125rem] text-ink">
            VITE_SUPABASE_URL
          </code>{' '}
          and{' '}
          <code className="rounded bg-ivory-deep px-1.5 py-0.5 text-[0.8125rem] text-ink">
            VITE_SUPABASE_ANON_KEY
          </code>{' '}
          at build time and rebuild.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild variant="primary">
            <Link to="/schools">Browse the schools</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/about">What this prototype is</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
