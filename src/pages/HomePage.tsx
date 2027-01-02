import { ArrowRight, Compass, ListChecks, Search, Send } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { SchoolCard } from '@/components/SchoolCard'
import { Reveal } from '@/components/Reveal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SCHOOLS } from '@/data/schools'
import { EMPTY_FILTERS, filtersToParams, type SchoolFilters } from '@/lib/filters'
import { formatFeeRange } from '@/lib/format'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import type { Board, BoardingType, Gender } from '@/types/school'

/** Builds a real, filter-driven link so the chips below actually filter. */
function schoolsHref(patch: Partial<SchoolFilters>): string {
  const params = filtersToParams({ ...EMPTY_FILTERS, ...patch })
  const query = params.toString()
  return query ? `/schools?${query}` : '/schools'
}

const STEPS = [
  {
    icon: Search,
    title: 'Search with filters that matter',
    text: 'Board, boarding type, gender, grades offered, annual fee band and scholarships. Filters live in the URL, so a shortlist can be sent to a partner or a parent.',
  },
  {
    icon: ListChecks,
    title: 'Compare up to three schools',
    text: 'Put three profiles side by side on the facts that actually decide a boarding choice: fees, boards, grades covered and campus facilities.',
  },
  {
    icon: Send,
    title: 'Enquire, then track it',
    text: 'Phase 3 adds a saved enquiry that a parent, the school and an agent can all see — with an audit trail, not a lost email.',
  },
] as const

const ROLES = [
  {
    name: 'Parents',
    body: 'Search, compare and enquire without creating an account just to look. An account is only needed to track enquiries.',
    phase: 'Live: search, compare, enquire, track',
  },
  {
    name: 'School partners',
    body: 'A partner account sees enquiries for its own school only — enforced in the database, not just hidden in the interface.',
    phase: 'Live: lead board and status changes',
  },
  {
    name: 'Education agents',
    body: 'Agents see the families they referred and can add a note to a lead, so a recommendation has a record behind it.',
    phase: 'Live: assigned leads, notes, matching',
  },
  {
    name: 'Administrators',
    body: 'Read access to every school and enquiry, plus the demo accounts. Deliberately narrow: admin is not a superuser by default.',
    phase: 'Live: read-only oversight',
  },
] as const

export function HomePage() {
  useDocumentTitle('Find a boarding school with fewer guesses')
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  const data = useMemo(() => {
    const boards = new Set<string>()
    const cities = new Set<string>()
    for (const school of SCHOOLS) {
      for (const boardName of school.boards) boards.add(boardName)
      cities.add(school.city)
    }
    const fees = SCHOOLS.flatMap((school) => [school.annualFeeMin, school.annualFeeMax])
    return {
      schools: SCHOOLS.length,
      boards: boards.size,
      cities: cities.size,
      minFee: Math.min(...fees),
      maxFee: Math.max(...fees),
      byBoard: [...boards].map((name) => ({
        name: name as Board,
        count: SCHOOLS.filter((school) => school.boards.includes(name as Board)).length,
      })),
    }
  }, [])

  const featured = useMemo(
    () =>
      ['kaveri-valley-international-school', 'anvaya-forest-school', 'sri-vedanta-vidyalaya']
        .map((slug) => SCHOOLS.find((school) => school.slug === slug))
        .filter((school) => school !== undefined),
    [],
  )

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = query.trim()
    navigate(trimmed === '' ? '/schools' : `/schools?q=${encodeURIComponent(trimmed)}`)
  }

  return (
    <>
      {/* Hero */}
      <section className="on-dark bg-navy text-ivory">
        <div className="wrap grid gap-14 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-24">
          <div>
            <p className="eyebrow flex items-center gap-2 text-gold">
              <span className="inline-block h-px w-8 bg-gold" aria-hidden="true" />
              Boarding school discovery · India
            </p>
            <h1 className="display-1 mt-5 text-ivory">
              Choose a boarding school
              <span className="text-mist"> with fewer guesses.</span>
            </h1>
            <p className="lede mt-6 max-w-xl text-mist">
              One place to search boarding schools by the things that decide it — board, boarding
              type, grades offered and an honest fee band — then compare three side by side before
              you speak to anyone.
            </p>

            <form onSubmit={handleSearch} className="mt-8 max-w-xl" role="search">
              <label htmlFor="hero-search" className="eyebrow block text-mist">
                Search schools
              </label>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <Input
                  id="hero-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Try “IB”, “girls”, “Panchgani” or “under 3 lakh”"
                  className="h-12 border-ivory/25 bg-ivory text-ink placeholder:text-muted/80 sm:flex-1"
                  autoComplete="off"
                />
                <Button type="submit" variant="onDark" size="lg" className="sm:w-auto">
                  <Search aria-hidden="true" />
                  Search
                </Button>
              </div>
            </form>

            <div className="mt-6">
              <p className="text-xs uppercase tracking-wide text-mist">Popular starting points</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {[
                  { label: 'IB schools', href: schoolsHref({ boards: ['IB'] }) },
                  { label: "Girls' schools", href: schoolsHref({ genders: ["Girls' school"] as Gender[] }) },
                  { label: 'Full boarding', href: schoolsHref({ boardingTypes: ['Full boarding'] as BoardingType[] }) },
                  { label: 'Under ₹3 lakh', href: schoolsHref({ feeBand: 'under-3' }) },
                ].map((chip) => (
                  <li key={chip.label}>
                    <Link
                      to={chip.href}
                      className="inline-flex h-8 items-center rounded-sm border border-ivory/25 px-3 text-[0.8125rem] text-ivory transition-colors hover:border-gold hover:text-gold"
                    >
                      {chip.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Honest dataset summary: these numbers describe the demo file, not the real world. */}
          <aside className="border border-ivory/20 p-6 lg:p-8">
            <div className="flex items-center justify-between">
              <h2 className="eyebrow text-gold">This demo dataset</h2>
              <span className="h-2 w-2 rounded-full bg-gold" aria-hidden="true" />
            </div>
            <dl className="mt-6 divide-y divide-ivory/15">
              {[
                { label: 'Fictional schools', value: String(data.schools) },
                { label: 'Boards represented', value: String(data.boards) },
                { label: 'Cities', value: String(data.cities) },
                {
                  label: 'Annual fee range',
                  value: formatFeeRange(data.minFee, data.maxFee).replace(' / year', ''),
                },
              ].map((row) => (
                <div key={row.label} className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-sm text-mist">{row.label}</dt>
                  <dd className="font-heading text-lg font-bold text-ivory">{row.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 border-t border-ivory/15 pt-4 text-xs leading-relaxed text-mist">
              Nothing here is a real school. No ratings, reviews, placement figures or verification
              badges are shown anywhere in this prototype — there is no source for them.
            </p>
          </aside>
        </div>
      </section>

      {/* How it works */}
      <section className="wrap py-16 sm:py-20" aria-labelledby="how-heading">
        <Reveal>
          <p className="eyebrow text-gold-deep">How this works</p>
          <h2 id="how-heading" className="display-2 mt-3 max-w-2xl">
            Three steps, and no enquiry leaves the building until it is saved
          </h2>
        </Reveal>
        <ol className="mt-10 grid gap-px border border-sand bg-sand sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <Reveal as="li" key={step.title} delay={index * 0.06} className="bg-ivory p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-sm bg-navy text-ivory">
                  <step.icon className="size-5" aria-hidden="true" />
                </span>
                <span className="font-heading text-sm font-bold text-sand-deep">
                  0{index + 1}
                </span>
              </div>
              <h3 className="display-3 mt-5">{step.title}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{step.text}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Browse by board */}
      <section className="border-y border-sand bg-ivory-deep py-12" aria-labelledby="board-heading">
        <div className="wrap">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow text-gold-deep">Start with a syllabus</p>
              <h2 id="board-heading" className="display-2 mt-3">
                Browse by board
              </h2>
            </div>
            <Link to="/schools" className="link-quiet inline-flex items-center gap-1.5 text-sm font-medium">
              See every school
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <ul className="mt-8 flex flex-wrap gap-3">
            {data.byBoard
              .sort((a, b) => b.count - a.count)
              .map((board) => (
                <li key={board.name}>
                  <Link
                    to={schoolsHref({ boards: [board.name] })}
                    className="group flex items-baseline gap-2 rounded-sm border border-sand-deep bg-white px-4 py-3 transition-colors hover:border-navy"
                  >
                    <span className="font-heading font-semibold text-navy">{board.name}</span>
                    <span className="text-xs text-muted">
                      {board.count} {board.count === 1 ? 'school' : 'schools'}
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      </section>

      {/* Featured */}
      <section className="wrap py-16 sm:py-20" aria-labelledby="featured-heading">
        <Reveal>
          <p className="eyebrow text-gold-deep">From the demo set</p>
          <h2 id="featured-heading" className="display-2 mt-3">
            Three very different schools
          </h2>
          <p className="mt-3 max-w-2xl text-[0.9375rem] text-muted">
            Included to show the range: an international campus school, a young forest school and the
            cheapest boarding option in the set. Same interface, very different families.
          </p>
        </Reveal>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((school, index) => (
            <Reveal key={school.slug} delay={index * 0.05}>
              <SchoolCard school={school} className="h-full" />
            </Reveal>
          ))}
        </div>
        <div className="mt-8">
          <Button asChild variant="outline">
            <Link to="/schools">
              Browse all {data.schools} schools
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Roles */}
      <section className="border-t border-sand bg-white py-16 sm:py-20" aria-labelledby="roles-heading">
        <div className="wrap">
          <Reveal>
            <p className="eyebrow text-gold-deep">Where this is going</p>
            <h2 id="roles-heading" className="display-2 mt-3 max-w-2xl">
              Four kinds of user, four different views of one enquiry
            </h2>
            <p className="mt-3 max-w-2xl text-[0.9375rem] text-muted">
              Sign-in, enquiries and all four dashboards are built and connected to the database.
              Accounts beyond the demo set are not open yet, and nothing on this page pretends
              otherwise.
            </p>
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {ROLES.map((role, index) => (
              <Reveal key={role.name} delay={index * 0.04} className="border-t-2 border-navy/15 pt-5">
                <h3 className="display-3">{role.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{role.body}</p>
                <p className="eyebrow mt-4 text-[0.625rem] text-gold-deep">{role.phase}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="wrap pb-4 pt-16 sm:pt-20">
        <div className="border border-sand bg-ivory-deep px-6 py-10 sm:px-10 sm:py-12">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Compass className="size-6 text-gold-deep" aria-hidden="true" />
              <h2 className="display-2 mt-4 max-w-xl">Start with a shortlist, not a brochure</h2>
              <p className="mt-3 max-w-xl text-[0.9375rem] text-muted">
                Filter down to three schools, compare them on facts, and only then pick up the phone.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/schools">Find schools</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/quiz">Find my school</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/compare">See the compare view</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
