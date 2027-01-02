import { ArrowRight, Columns3, Link2, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ComparePresence, WatchingDot } from '@/components/ComparePresence'
import { CopyLinkButton } from '@/components/CopyLinkButton'
import { Motif } from '@/components/Motif'
import { EmptyState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SCHOOLS } from '@/data/schools'
import {
  COMPARE_QUERY_KEY,
  MAX_COMPARE,
  buildCompareShareUrl,
  parseSharedCompare,
} from '@/lib/compare'
import { formatClassRange, formatFeeCompact, formatFeeRange } from '@/lib/format'
import { useCompare } from '@/lib/useCompare'
import { useComparePresence } from '@/lib/useComparePresence'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { cn } from '@/lib/utils'
import type { School } from '@/types/school'

interface CompareRow {
  /** Full label, used from `sm` up. */
  label: string
  /** Short label for phones, where the attribute column is ~76px. */
  shortLabel: string
  value: (school: School) => string
  /** Shorter value for phones, when the full one would wrap into a wall of text. */
  compactValue?: (school: School) => string
}

const ROWS: CompareRow[] = [
  { label: 'Location', shortLabel: 'Where', value: (s) => `${s.city}, ${s.state}` },
  { label: 'Boarding type', shortLabel: 'Boarding', value: (s) => s.boardingType },
  { label: 'Gender', shortLabel: 'Gender', value: (s) => s.gender },
  { label: 'Boards', shortLabel: 'Boards', value: (s) => s.boards.join(' · ') },
  {
    label: 'Grades offered',
    shortLabel: 'Grades',
    value: (s) => formatClassRange(s.gradesFrom, s.gradesTo),
    compactValue: (s) => `${s.gradesFrom}–${s.gradesTo}`,
  },
  {
    label: 'Annual fees',
    shortLabel: 'Fees',
    value: (s) => formatFeeRange(s.annualFeeMin, s.annualFeeMax),
    compactValue: (s) => formatFeeCompact(s.annualFeeMin, s.annualFeeMax),
  },
  { label: 'Founded', shortLabel: 'Founded', value: (s) => String(s.foundedYear) },
  {
    label: 'Students per teacher',
    shortLabel: 'Ratio',
    value: (s) => s.studentTeacherRatio,
  },
  { label: 'Max class size', shortLabel: 'Class', value: (s) => String(s.maxClassSize) },
  { label: 'Campus', shortLabel: 'Campus', value: (s) => `${s.campusAcres} acres` },
  { label: 'Languages', shortLabel: 'Lang.', value: (s) => s.languages.join(', ') },
  {
    label: 'Scholarships',
    shortLabel: 'Scholar.',
    value: (s) => (s.scholarships ? 'Fee remissions offered' : 'Not stated'),
    compactValue: (s) => (s.scholarships ? 'Remissions' : 'Not stated'),
  },
  { label: 'Nearest airport', shortLabel: 'Airport', value: (s) => s.nearestAirport },
  {
    label: 'Facilities',
    shortLabel: 'Facilities',
    value: (s) => s.facilities.join(', '),
    compactValue: (s) => `${s.facilities.length} listed`,
  },
]

export function ComparePage() {
  useDocumentTitle('Compare schools')
  const { slugs, remove, clear, replaceAll } = useCompare()
  const [searchParams] = useSearchParams()
  const [imported, setImported] = useState(0)

  const seeded = useRef(false)

  // A shared link (?schools=a,b) opens this page with that list already loaded.
  // It runs once per mount: the URL keeps the parameter, so a refresh or a
  // bookmark reopens the same comparison, while edits live in local storage.
  useEffect(() => {
    if (seeded.current) return
    const raw = searchParams.get(COMPARE_QUERY_KEY)
    if (!raw) return
    seeded.current = true
    const shared = parseSharedCompare(
      raw,
      SCHOOLS.map((school) => school.slug),
    )
    if (!shared.length) return
    replaceAll(shared)
// eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot acknowledgement that a shared link was applied
    setImported(shared.length)
  }, [searchParams, replaceAll])

  // Stale slugs (an old link, a school removed from the demo set) are ignored.
  const schools = useMemo(
    () =>
      slugs
        .map((slug) => SCHOOLS.find((school) => school.slug === slug))
        .filter((school) => school !== undefined),
    [slugs],
  )

  /*
    Live presence. It costs one websocket on a page a visitor opens on purpose,
    and it is the only place on the site that talks to the network unprompted —
    which is why the sentence under the heading was rewritten to say so.
  */
  const { watchers } = useComparePresence(useMemo(() => schools.map((school) => school.slug), [schools]))
  const watchersBySchool = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const watcher of watchers) {
      for (const slug of watcher.schools) counts[slug] = (counts[slug] ?? 0) + 1
    }
    return counts
  }, [watchers])

  return (
    <>
      <section className="border-b border-sand bg-white">
        <div className="wrap py-10 sm:py-14">
          <p className="eyebrow text-gold-deep">Shortlist</p>
          <h1 className="display-1 mt-3">Compare schools</h1>
          <p className="lede mt-4 max-w-2xl text-muted">
            Up to {MAX_COMPARE} schools on the facts that decide a boarding choice. Your list is saved
            in this browser only — it is not an account. The one thing this page sends is a random
            per-tab id and the schools on screen, and only so it can show how many other parents are
            comparing at the same moment.
          </p>
          <ComparePresence watchers={watchers} className="mt-4" />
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
            {imported > 0 ? (
              <p
                role="status"
                className="mb-4 flex items-start gap-2 border border-forest/30 bg-forest/5 px-3 py-2 text-sm text-forest-deep"
              >
                <Link2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  Loaded {imported} {imported === 1 ? 'school' : 'schools'} from a shared link. The
                  list is yours now — add or remove schools and share it again.
                </span>
              </p>
            ) : null}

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
                {schools.length >= 2 ? (
                  <CopyLinkButton url={buildCompareShareUrl(slugs)} label="Share this comparison" />
                ) : null}
                <Button variant="ghost" size="sm" onClick={clear}>
                  <X aria-hidden="true" />
                  Clear all
                </Button>
              </div>
            </div>

            {/*
              One table for every width. On a phone the attribute column is 76px
              and the two or three school columns share what is left, so three
              schools always fit without sideways scrolling. The header row is
              sticky, so the school names stay on screen while you read down.
              No overflow container: an overflow-x wrapper would silently break
              `position: sticky` and reintroduce sideways scrolling.
            */}
            <table className="mt-6 w-full table-fixed border-separate border-spacing-0 text-left">
              <caption className="sr-only">
                Comparison of {schools.map((school) => school.name).join(', ')}
              </caption>
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="sticky top-16 z-20 w-[4.75rem] border-b border-sand bg-ivory py-2 pr-2 align-bottom sm:top-[4.5rem] sm:w-44 sm:py-3 sm:pr-4"
                  >
                    <span className="eyebrow text-[0.5625rem] text-gold-deep sm:text-[0.6875rem]">
                      Compare
                    </span>
                  </th>
                  {schools.map((school, index) => (
                    <th
                      key={school.slug}
                      scope="col"
                      className={cn(
                        'sticky top-16 z-20 border-b border-sand bg-ivory px-1.5 py-2 align-bottom sm:top-[4.5rem] sm:px-3 sm:py-3',
                        index === 0 && 'border-l',
                      )}
                    >
                      <div className="mb-2 hidden h-12 overflow-hidden border border-sand sm:block">
                        <Motif index={school.motif} />
                      </div>
                      <Link
                        to={`/schools/${school.slug}`}
                        className="block break-words font-heading text-[0.6875rem] font-bold leading-tight text-navy hover:underline hover:decoration-sand-deep hover:underline-offset-2 sm:text-base sm:leading-snug"
                      >
                        {school.name}
                      </Link>
                      {/* Someone else has this school on screen: a live dot, with
                          the count read out politely rather than by aria-label on
                          the header (which would wipe the school's own name). */}
                      <WatchingDot count={watchersBySchool[school.slug] ?? 0} />
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Remove ${school.name} from comparison`}
                        onClick={() => remove(school.slug)}
                        className="mt-1 size-10 px-0 sm:mt-2 sm:h-9 sm:w-auto sm:px-3"
                      >
                        <X aria-hidden="true" />
                        <span aria-hidden="true" className="hidden sm:inline">
                          Remove
                        </span>
                      </Button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROWS.map((row, rowIndex) => (
                  <tr key={row.label} className={rowIndex % 2 === 1 ? 'bg-white/60' : undefined}>
                    <th
                      scope="row"
                      className="border-b border-sand py-2 pr-2 text-left align-top text-[0.6875rem] font-medium uppercase leading-snug tracking-wide text-muted sm:py-3 sm:pr-4 sm:text-sm sm:normal-case sm:tracking-normal"
                    >
                      <span className="sm:hidden">{row.shortLabel}</span>
                      <span className="hidden sm:inline">{row.label}</span>
                    </th>
                    {schools.map((school, index) => (
                      <td
                        key={school.slug}
                        className={cn(
                          'break-words border-b border-sand px-1.5 py-2 align-top text-[0.6875rem] leading-snug text-ink sm:px-3 sm:py-3 sm:text-sm',
                          index === 0 && 'border-l',
                        )}
                      >
                        {row.compactValue ? (
                          <>
                            <span className="sm:hidden">{row.compactValue(school)}</span>
                            <span className="hidden sm:inline">{row.value(school)}</span>
                          </>
                        ) : (
                          row.value(school)
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>

            <p className="mt-4 max-w-2xl text-xs leading-relaxed text-muted">
              A shared link carries only the schools' names in its address — no account, no answers
              and no personal detail. Anyone who opens it sees the same public facts you do.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Badge variant="demo">Demo data</Badge>
              <p className="max-w-2xl text-xs leading-relaxed text-muted">
                Every value comes from the fictional demo dataset. Comparison deliberately omits
                rankings, reviews and pass rates — none of that exists for these schools.
              </p>
            </div>
          </>
        )}
      </div>
    </>
  )
}
