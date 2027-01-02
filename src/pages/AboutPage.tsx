import { Check, ExternalLink, Minus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SCHOOLS } from '@/data/schools'
import { NON_AFFILIATION_NOTICE, SAMPLE_DATA_NOTICE, SITE_NAME } from '@/lib/constants'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

const BUILT = [
  'School directory with filters for board, boarding type, gender, state, fee band, class and scholarships.',
  'Filter state kept in the URL, so any view can be shared or refreshed without losing it.',
  `${SCHOOLS.length} fictional school profiles with fees, grades, facilities and admissions notes.`,
  'Compare up to three schools, saved in this browser only.',
  'Responsive from 360px up, keyboard navigable, with measured colour contrast and reduced-motion support.',
  'Unit and component tests for filters, matching, permissions screens and the enquiry flow (Vitest), plus browser smoke tests on a desktop and a phone viewport in CI (Playwright).',
  'Accounts with PKCE sign-in, and row-level security enforced in Postgres rather than the interface.',
  'A saved admission enquiry with a status trail, and dashboards for parents, schools, agents and administrators.',
  'A rule-based matching quiz where every point is explained, and shareable compare links.',
]

const NOT_BUILT = [
  'Real school data, real admissions deadlines or any verification of either.',
  'Ratings, reviews, pass rates or placement statistics — this site has no source for them.',
  'A real agent commission or referral-payment flow.',
  'Email or SMS notifications: status changes are visible in the dashboards only.',
]

export function AboutPage() {
  useDocumentTitle('About')

  return (
    <>
      <section className="border-b border-sand bg-white">
        <div className="wrap py-10 sm:py-14">
          <Badge variant="demo">Sample data</Badge>
          <h1 className="display-1 mt-4 max-w-3xl">About {SITE_NAME}</h1>
          <p className="lede mt-4 max-w-2xl text-muted">
            Discover. Compare. Belong. Boarding-school discovery and admissions in one place: search
            on facts you can check,
            put three schools side by side, and send one enquiry that a named person owns. What the
            site does with a family’s details is described below, in full.
          </p>
        </div>
      </section>

      <div className="wrap py-10 sm:py-14">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-10">
            <section aria-labelledby="why">
              <p className="eyebrow text-gold-deep">The problem</p>
              <h2 id="why" className="display-2 mt-2">
                Boarding school research is scattered, and the useful facts are buried
              </h2>
              <div className="mt-4 space-y-3 text-[0.9375rem] leading-relaxed text-ink/90">
                <p>
                  A parent trying to choose a boarding school usually ends up with PDFs, WhatsApp
                  forwards and a dozen open tabs. The facts that decide the choice — does the school
                  board weekly or full term, which boards does it teach, which classes does it cover,
                  what does a year actually cost — are rarely in one comparable place.
                </p>
                <p>
                  This site puts those facts first, keeps the search state in the URL, and makes
                  comparison a feature rather than a spreadsheet. Then it does the part that usually
                  breaks: an enquiry that is saved, owned by a named person and visible only to the
                  people allowed to see it — enforced by row-level security, not by the interface.
                </p>
              </div>
            </section>

            <section aria-labelledby="honesty">
              <p className="eyebrow text-gold-deep">Data honesty</p>
              <h2 id="honesty" className="display-2 mt-2">
                Everything about a school here is fictional
              </h2>
              <p className="mt-4 text-[0.9375rem] leading-relaxed text-ink/90">{SAMPLE_DATA_NOTICE}</p>
              <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink/90">
                There are no ratings, reviews, testimonials, placement percentages or verification
                badges anywhere on this site. The project has no source for that information, and
                inventing it would undermine the only thing an admissions tool has to offer: trust.
                Each listing is labelled as demo data at the point where it appears.
              </p>
              <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink/90">
                The design, copy and code are original. No branding, content or layout was taken
                from another school-listing service.
              </p>
              <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink/90">
                A real institute that wants to be listed can{' '}
                <Link to="/register-institute" className="underline underline-offset-4">
                  send a registration request
                </Link>
                . A person reads it, and nothing goes on the site until the school has stated it
                itself.
              </p>
            </section>

            <section aria-labelledby="built">
              <p className="eyebrow text-gold-deep">Status</p>
              <h2 id="built" className="display-2 mt-2">
                What works, and what does not
              </h2>
              <div className="mt-5 grid gap-6 sm:grid-cols-2">
                <div>
                  <h3 className="font-heading text-sm font-bold uppercase tracking-wide text-forest-deep">
                    Working now
                  </h3>
                  <ul className="mt-3 space-y-2.5">
                    {BUILT.map((item) => (
                      <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-ink/90">
                        <Check className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-heading text-sm font-bold uppercase tracking-wide text-muted">
                    Not built yet
                  </h3>
                  <ul className="mt-3 space-y-2.5">
                    {NOT_BUILT.map((item) => (
                      <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-muted">
                        <Minus className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            <section aria-labelledby="privacy">
              <p className="eyebrow text-gold-deep">Privacy</p>
              <h2 id="privacy" className="display-2 mt-2">
                No tracking, no analytics, no cookies
              </h2>
              <p className="mt-4 text-[0.9375rem] leading-relaxed text-ink/90">
                The only thing stored in your browser is the compare list, in local storage. There is
                no analytics script, no advertising pixel and no third-party font request: the type is
                self-hosted with the site. The account screens send only the Supabase project URL and
                its public anon key to the browser; the database enforces the permissions, not the
                interface.
              </p>
            </section>
          </div>

          <aside className="space-y-4">
            <div className="border border-sand bg-white p-5">
              <h2 className="display-3 text-base">Stack</h2>
              <dl className="mt-3 space-y-2 text-sm">
                {[
                  ['Interface', 'React 19, Vite, TypeScript (strict)'],
                  ['Routing', 'React Router (BrowserRouter), prerendered pages'],
                  ['Styling', 'Tailwind CSS, shadcn/ui-style components'],
                  ['Motion', 'Motion, reduced-motion aware'],
                  ['Icons', 'Lucide'],
                  ['Backend', 'Supabase: Postgres, Auth (PKCE), RLS'],
                  ['Tests', 'Vitest (260 tests, 79 SQL access rules), Playwright in CI'],
                  ['Delivery', 'Vercel (canonical) and a noindex GitHub Pages mirror'],
                ].map(([label, value]) => (
                  <div key={label} className="border-b border-sand pb-2 last:border-b-0 last:pb-0">
                    <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
                    <dd className="mt-0.5 text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="border border-sand bg-ivory-deep p-5">
              <h2 className="display-3 text-base">Source</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                The repository is public, including the phase plan and the known limitations.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-4 w-full">
                <a
                  href="https://github.com/Developer3477/boardingedu-prototype"
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  Open on GitHub
                  <ExternalLink aria-hidden="true" />
                </a>
              </Button>
            </div>

            <div className="border border-sand bg-white p-5">
              <h2 className="display-3 text-base">Next</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Start with the directory, or put two schools side by side and see whether the compare
                view actually helps.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <Button asChild size="sm">
                  <Link to="/schools">Find schools</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link to="/compare">Compare schools</Link>
                </Button>
              </div>
            </div>

            <p className="px-1 text-xs leading-relaxed text-muted">{NON_AFFILIATION_NOTICE}</p>
          </aside>
        </div>
      </div>
    </>
  )
}
