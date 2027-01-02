import { Link } from 'react-router-dom'
import { NON_AFFILIATION_NOTICE, SAMPLE_DATA_NOTICE, SITE_NAME } from '@/lib/constants'
import { Wordmark } from '@/components/layout/Wordmark'

export function SiteFooter() {
  return (
    <footer className="on-dark mt-20 bg-navy text-ivory">
      <div className="wrap py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Wordmark tone="dark" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-mist">{SAMPLE_DATA_NOTICE}</p>
          </div>

          <nav aria-label="Footer" className="text-sm">
            <h2 className="eyebrow text-gold">Explore</h2>
            <ul className="mt-4 space-y-2.5">
              {[
                { to: '/schools', label: 'Find a school' },
                { to: '/quiz', label: 'Find my school quiz' },
                { to: '/compare', label: 'Compare schools' },
                { to: '/about', label: 'About' },
                { to: '/register-institute', label: 'Register your institute' },
              ].map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="rounded-sm text-mist underline-offset-4 transition-colors hover:text-ivory hover:underline"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="text-sm">
            <h2 className="eyebrow text-gold">Status</h2>
            <ul className="mt-4 space-y-2.5 text-mist">
              <li>Search, profiles, quiz and compare work without an account.</li>
              <li>Sign-in, enquiries and four dashboards run on Postgres.</li>
              <li>Listings marked “Demo data” are fictional samples.</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-ivory/15 pt-6 text-xs leading-relaxed text-mist sm:flex-row sm:items-start sm:justify-between">
          <p className="max-w-xl">{NON_AFFILIATION_NOTICE}</p>
          <p className="whitespace-nowrap">{SITE_NAME} · boarding school discovery</p>
        </div>
      </div>
    </footer>
  )
}
