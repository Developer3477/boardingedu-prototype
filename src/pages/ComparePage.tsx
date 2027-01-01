import { ArrowRight, Columns3, X } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Motif } from '@/components/Motif'
import { EmptyState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SCHOOLS } from '@/data/schools'
import { MAX_COMPARE } from '@/lib/compare'
import { formatClassRange, formatFeeRange } from '@/lib/format'
import { useCompare } from '@/lib/useCompare'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import type { School } from '@/types/school'

interface CompareRow {
  label: string
  value: (school: School) => string
}

const ROWS: CompareRow[] = [
  { label: 'Location', value: (school) => `${school.city}, ${school.state}` },
  { label: 'Boarding type', value: (school) => school.boardingType },
  { label: 'Gender', value: (school) => school.gender },
  { label: 'Boards', value: (school) => school.boards.join(' · ') },
  { label: 'Grades offered', value: (school) => formatClassRange(school.gradesFrom, school.gradesTo) },
  { label: 'Annual fees', value: (school) => formatFeeRange(school.annualFeeMin, school.annualFeeMax) },
  { label: 'Founded', value: (school) => String(school.foundedYear) },
  { label: 'Students per teacher', value: (school) => school.studentTeacherRatio },
  { label: 'Max class size', value: (school) => String(school.maxClassSize) },
  { label: 'Campus', value: (school) => `${school.campusAcres} acres` },
  { label: 'Languages', value: (school) => school.languages.join(', ') },
  { label: 'Scholarships', value: (school) => (school.scholarships ? 'Fee remissions offered' : 'Not stated') },
  { label: 'Nearest airport', value: (school) => school.nearestAirport },
  { label: 'Facilities', value: (school) => school.facilities.join(', ') },
]

export function ComparePage() {
  useDocumentTitle('Compare schools')
  const { slugs, remove, clear } = useCompare()

  // Stale slugs (an old link, a school removed from the demo set) are ignored.
  const schools = useMemo(
    () => slugs.map((slug) => SCHOOLS.find((school) => school.slug === slug)).filter((school) => school !== undefined),
    [slugs],
  )

  return (
    <>
      <section className="border-b border-sand bg-white">
        <div className="wrap py-10 sm:py-14">
          <p className="eyebrow text-gold-deep">Shortlist</p>
          <h1 className="display-1 mt-3">Compare schools</h1>
          <p className="lede mt-4 max-w-2xl text-muted">
            Up to {MAX_COMPARE} schools side by side on the facts that decide a boarding choice. Your
            list is saved in this browser only — it is not an account and it is not sent anywhere.
          </p>
        </div>
      </section>

      <div className="wrap py-8 sm:py-12">
        {schools.length === 0 ? (
          <EmptyState
            icon={<Columns3 className="size-5" aria-hidden="true" />}
            title="Nothing to compare yet"
            description="Add a school from the directory or from any profile page. Comparison works best with two or three schools that differ in at least two things."
            action={
              <Button asChild>
                <Link to="/schools">
                  Find schools
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            }
          />
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-4">
              <p className="text-sm text-muted">
                <span className="font-semibold text-navy">{schools.length}</span> of {MAX_COMPARE}{' '}
                selected
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {schools.length < MAX_COMPARE ? (
                  <Button asChild variant="outline" size="sm">
                    <Link to="/schools">Add another school</Link>
                  </Button>
                ) : (
                  <p className="text-xs text-muted">Remove one to swap in another.</p>
                )}
                <Button variant="ghost" size="sm" onClick={clear}>
                  <X aria-hidden="true" />
                  Clear all
                </Button>
              </div>
            </div>

            {/* Wide screens: a real table, so rows line up and screen readers get the structure. */}
            <div className="mt-6 hidden overflow-x-auto lg:block">
              <table className="w-full border-collapse text-left text-sm">
                <caption className="sr-only">
                  Comparison of {schools.map((school) => school.name).join(', ')}
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="w-48 border-b border-sand p-3 align-bottom">
                      <span className="eyebrow text-gold-deep">Compare</span>
                    </th>
                    {schools.map((school) => (
                      <th
                        key={school.slug}
                        scope="col"
                        className="min-w-[15rem] border-b border-sand p-3 align-bottom"
                      >
                        <div className="mb-3 h-14 overflow-hidden border border-sand bg-ivory-deep">
                          <Motif index={school.motif} />
                        </div>
                        <Link
                          to={`/schools/${school.slug}`}
                          className="font-heading text-base font-bold text-navy hover:underline hover:decoration-sand-deep hover:underline-offset-4"
                        >
                          {school.name}
                        </Link>
                        <div className="mt-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Remove ${school.name} from comparison`}
                            onClick={() => remove(school.slug)}
                          >
                            <X aria-hidden="true" />
                            <span aria-hidden="true">Remove</span>
                          </Button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map((row, index) => (
                    <tr key={row.label} className={index % 2 === 1 ? 'bg-white/60' : undefined}>
                      <th scope="row" className="border-b border-sand p-3 align-top font-medium text-muted">
                        {row.label}
                      </th>
                      {schools.map((school) => (
                        <td key={school.slug} className="border-b border-sand p-3 align-top text-ink">
                          {row.value(school)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phones and tablets: a scrolling table would be unusable, so compare cards stack. */}
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:hidden">
              {schools.map((school) => (
                <article key={school.slug} className="border border-sand bg-white">
                  <div className="h-16 overflow-hidden border-b border-sand bg-ivory-deep">
                    <Motif index={school.motif} />
                  </div>
                  <div className="p-5">
                    <Badge variant="demo">Demo data</Badge>
                    <h2 className="display-3 mt-2 text-[1.125rem]">
                      <Link
                        to={`/schools/${school.slug}`}
                        className="hover:underline hover:decoration-sand-deep hover:underline-offset-4"
                      >
                        {school.name}
                      </Link>
                    </h2>
                    <dl className="mt-4">
                      {ROWS.map((row) => (
                        <div
                          key={row.label}
                          className="flex items-baseline justify-between gap-3 border-b border-sand py-2 last:border-b-0"
                        >
                          <dt className="text-xs uppercase tracking-wide text-muted">{row.label}</dt>
                          <dd className="text-right text-sm text-ink">{row.value(school)}</dd>
                        </div>
                      ))}
                    </dl>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-4 w-full"
                      aria-label={`Remove ${school.name} from comparison`}
                      onClick={() => remove(school.slug)}
                    >
                      <X aria-hidden="true" />
                      <span aria-hidden="true">Remove</span>
                    </Button>
                  </div>
                </article>
              ))}
            </div>

            <p className="mt-8 max-w-2xl text-xs leading-relaxed text-muted">
              Every value above comes from the fictional demo dataset. Comparison deliberately omits
              rankings, reviews and pass rates — none of that exists for these schools, and inventing
              it would make the prototype useless as a decision tool.
            </p>
          </>
        )}
      </div>
    </>
  )
}
