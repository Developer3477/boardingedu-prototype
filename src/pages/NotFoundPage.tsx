import { ArrowLeft, Search } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export function NotFoundPage() {
  useDocumentTitle('Page not found')
  const location = useLocation()

  return (
    <div className="wrap py-20">
      <p className="eyebrow text-gold-deep">404</p>
      <h1 className="display-1 mt-3 max-w-2xl">That page does not exist</h1>
      <p className="mt-4 max-w-xl text-[0.9375rem] text-muted">
        The address <code className="rounded-sm bg-ivory-deep px-1.5 py-0.5 text-ink">{location.pathname}</code>{' '}
        is not part of this prototype. The directory is the best place to restart.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Button asChild>
          <Link to="/schools">
            <Search aria-hidden="true" />
            Find schools
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/">
            <ArrowLeft aria-hidden="true" />
            Home
          </Link>
        </Button>
      </div>
    </div>
  )
}
