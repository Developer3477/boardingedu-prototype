import { ArrowLeft, ArrowRight, MapPin, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CompareToggle } from '@/components/CompareToggle'
import { Motif } from '@/components/Motif'
import { CampusOrbit } from '@/components/motion/CampusOrbit'
import { photoSrcSet, photoUrl } from '@/lib/media'
import { SchoolCard } from '@/components/SchoolCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ADMISSION_STEPS, SCHOOLS, getSchoolBySlug } from '@/data/schools'
import { formatClassRange, formatFeeRange } from '@/lib/format'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import type { School } from '@/types/school'

function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-sand py-2.5 last:border-b-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-right text-sm font-medium text-ink">{value}</dd>
    </div>
  )
}

function Section({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string
  eyebrow?: string
  title: string
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id} className="border-t border-sand pt-8 first:border-t-0 first:pt-0">
      {eyebrow ? <p className="eyebrow text-gold-deep">{eyebrow}</p> : null}
      <h2 id={id} className="display-2 mt-2 text-[1.5rem] sm:text-[1.75rem]">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function ProfileFacts({ school }: { school: School }) {
  return (
    <>
      <h2 className="display-3">At a glance</h2>
      <dl className="mt-3">
        <FactRow label="Annual fees" value={formatFeeRange(school.annualFeeMin, school.annualFeeMax)} />
        <FactRow label="Grades" value={formatClassRange(school.gradesFrom, school.gradesTo)} />
        <FactRow label="Boarding" value={school.boardingType} />
        <FactRow label="Gender" value={school.gender} />
        <FactRow label="Boards" value={school.boards.join(' · ')} />
        <FactRow label="Founded" value={String(school.foundedYear)} />
        <FactRow label="Students per teacher" value={school.studentTeacherRatio} />
        <FactRow label="Max class size" value={String(school.maxClassSize)} />
        <FactRow label="Campus" value={`${school.campusAcres} acres`} />
        <FactRow label="Languages" value={school.languages.join(', ')} />
        <FactRow label="Nearest airport" value={school.nearestAirport} />
        <FactRow
          label="Scholarships"
          value={school.scholarships ? 'Fee remissions offered' : 'None stated in demo data'}
        />
      </dl>
    </>
  )
}

export function SchoolProfilePage() {
  const { slug } = useParams<{ slug: string }>()
  const school = slug ? getSchoolBySlug(slug) : undefined

  useDocumentTitle(school ? school.name : 'School not found')

  if (!school) {
    return (
      <div className="wrap py-20">
        <p className="eyebrow text-gold-deep">School not found</p>
        <h1 className="display-2 mt-3">That profile is not in the demo set</h1>
        <p className="mt-3 max-w-xl text-muted">
          The link may be old, or the school may not be one of the {SCHOOLS.length} listings on
          this site.
        </p>
        <Button asChild className="mt-6">
          <Link to="/schools">
            <ArrowLeft aria-hidden="true" />
            Back to the directory
          </Link>
        </Button>
      </div>
    )
  }

  const nearby = SCHOOLS.filter(
    (candidate) => candidate.state === school.state && candidate.slug !== school.slug,
  ).slice(0, 2)

  return (
    <>
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="border-b border-sand bg-white">
        <div className="wrap py-3">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
            <li>
              <Link to="/" className="rounded-sm hover:text-heading hover:underline">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link to="/schools" className="rounded-sm hover:text-heading hover:underline">
                Schools
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <span aria-current="page" className="font-medium text-navy">
                {school.name}
              </span>
            </li>
          </ol>
        </div>
      </nav>

      {/* Header */}
      <header className="border-b border-sand bg-white">
        <div className="wrap grid gap-8 py-8 sm:py-12 lg:grid-cols-[1.5fr_1fr] lg:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="demo">Demo data — fictional school</Badge>
              <Badge variant="outline">{school.region} India</Badge>
            </div>
            <h1 className="display-1 mt-4 text-[clamp(2rem,4.2vw,3.25rem)]">{school.name}</h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" aria-hidden="true" />
                {school.city}, {school.state}
              </span>
              <span aria-hidden="true">·</span>
              <span>{school.gender}</span>
              <span aria-hidden="true">·</span>
              <span>{school.boardingType}</span>
              <span aria-hidden="true">·</span>
              <span>{formatClassRange(school.gradesFrom, school.gradesTo)}</span>
            </p>
            <p className="lede mt-5 max-w-2xl text-ink/90">{school.summary}</p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {school.boards.map((board) => (
                <li key={board}>
                  <Badge variant="soft">{board}</Badge>
                </li>
              ))}
            </ul>
          </div>

          <figure>
            <div
              className="relative aspect-[3/2] w-full overflow-hidden border border-sand bg-ivory-deep"
              style={{ viewTransitionName: `plate-${school.slug}` }}
            >
              {school.photo ? (
                <img
                  src={photoUrl(school.photo.stem, 1200)}
                  srcSet={photoSrcSet(school.photo.stem)}
                  sizes="(min-width: 1024px) 30rem, 92vw"
                  width={1200}
                  height={800}
                  alt={school.photo.alt}
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              ) : (
                <Motif index={school.motif} />
              )}
              <p className="absolute bottom-3 left-4 rounded-sm bg-navy/70 px-2 py-1 font-heading text-xs font-semibold uppercase tracking-[0.15em] text-ivory">
                {school.city} · est. {school.foundedYear}
              </p>
            </div>
            {/*
              A visible caption, not just alt text. The photograph shows what a
              campus of this kind looks like; it is not this school, and nobody
              should have to inspect the accessibility tree to find that out.
            */}
            {school.photo ? (
              <figcaption className="mt-2 text-xs leading-relaxed text-muted">
                Illustrative photograph — not this school’s campus.
              </figcaption>
            ) : null}
          </figure>
        </div>
      </header>

      <div className="wrap py-10 sm:py-14">
        <div className="lg:grid lg:grid-cols-[1fr_20rem] lg:gap-12">
          {/* Main */}
          <div className="space-y-10">
            <Section id="campus" title="A look at the campus">
              <CampusOrbit className="aspect-[4/3] w-full sm:aspect-[16/10]" />
              {/*
                The same rule as the photograph above: this is a model of a
                boarding campus, not a survey of this one. Saying so costs a line
                and buys the trust that the rest of the page spends.
              */}
              <p className="mt-2 text-xs leading-relaxed text-muted">
                An illustrative three-dimensional model of a campus of this kind — five buildings
                around a quadrangle, a path and a ring of trees. It is not a survey of this school,
                and it is drawn from the same fictional data as everything else here.
              </p>
            </Section>

            <Section id="about" title="About this school">
              <p className="text-[0.9375rem] leading-relaxed text-ink/90">{school.summary}</p>
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                {school.highlights.map((highlight) => (
                  <div key={highlight.title} className="border-t-2 border-gold/70 pt-3">
                    <h3 className="font-heading text-[0.9375rem] font-bold text-navy">
                      {highlight.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{highlight.text}</p>
                  </div>
                ))}
              </div>
            </Section>

            <Section id="academics" eyebrow="Academics" title="Boards and grades offered">
              <p className="text-[0.9375rem] leading-relaxed text-ink/90">
                {school.name} teaches {formatClassRange(school.gradesFrom, school.gradesTo)} and follows{' '}
                {school.boards.length === 1 ? 'the' : ''} {school.boards.join(' and ')}. Languages of
                instruction and support: {school.languages.join(', ')}.
              </p>
              <dl className="mt-5 grid gap-4 sm:grid-cols-3">
                {[
                  { label: 'Boards', value: school.boards.join(' · ') },
                  { label: 'Grades', value: formatClassRange(school.gradesFrom, school.gradesTo) },
                  { label: 'Students per teacher', value: school.studentTeacherRatio },
                ].map((item) => (
                  <div key={item.label} className="border border-sand bg-white px-4 py-3">
                    <dt className="text-xs uppercase tracking-wide text-muted">{item.label}</dt>
                    <dd className="mt-1 font-heading font-semibold text-navy">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </Section>

            <Section id="boarding" eyebrow="Boarding" title="Life on campus">
              <p className="text-[0.9375rem] leading-relaxed text-ink/90">{school.campusLife}</p>
              <div className="mt-6">
                <h3 className="font-heading text-sm font-bold uppercase tracking-wide text-navy">
                  Facilities listed
                </h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {school.facilities.map((facility) => (
                    <li key={facility}>
                      <Badge variant="outline">{facility}</Badge>
                    </li>
                  ))}
                </ul>
              </div>
            </Section>

            <Section id="fees" eyebrow="Fees" title="Annual fees">
              <div className="border border-sand bg-white">
                <dl className="grid gap-px bg-sand sm:grid-cols-3">
                  {[
                    { label: 'Lowest annual fee', value: `₹${(school.annualFeeMin / 100000).toFixed(1)} lakh` },
                    { label: 'Highest annual fee', value: `₹${(school.annualFeeMax / 100000).toFixed(1)} lakh` },
                    {
                      label: 'Scholarships',
                      value: school.scholarships ? 'Fee remissions' : 'Not stated',
                    },
                  ].map((item) => (
                    <div key={item.label} className="bg-white px-5 py-4">
                      <dt className="text-xs uppercase tracking-wide text-muted">{item.label}</dt>
                      <dd className="mt-1 font-heading text-lg font-bold text-navy">{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-muted">
                Fee figures are invented for these sample listings. They exclude one-off admission and
                caution deposits, uniforms, transport and optional trips. A real listing should say
                exactly what a fee includes — this demo does not have that detail.
              </p>
            </Section>

            <Section id="admissions" eyebrow="Admissions" title="How the process usually runs">
              <ol className="space-y-4">
                {ADMISSION_STEPS.map((step, index) => (
                  <li key={step.title} className="flex gap-4">
                    <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-sm bg-navy font-heading text-xs font-bold text-ivory">
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="font-heading text-[0.9375rem] font-bold text-navy">
                        {step.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted">{step.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-5 border-l-2 border-gold bg-ivory-deep px-4 py-3 text-sm text-ink/90">
                <strong className="font-semibold">Admissions note for this school:</strong>{' '}
                {school.admissionNote}
              </p>
              <p className="mt-4 text-xs leading-relaxed text-muted">
                The enquiry is saved to the database with a permission model, not sent as an email:
                only this school, the agent who referred you and the site administrator can read it.
              </p>
              <Button asChild variant="primary" size="md" className="mt-5">
                <Link to={`/enquiry/${school.slug}`}>Start an enquiry for this school</Link>
              </Button>
            </Section>

            <Section id="dates" eyebrow="Timeline" title="Key dates">
              <ul className="divide-y divide-sand border-y border-sand">
                {school.keyDates.map((keyDate) => (
                  <li key={keyDate.label} className="flex flex-wrap justify-between gap-2 py-3">
                    <span className="text-sm font-medium text-ink">{keyDate.label}</span>
                    <span className="text-sm text-muted">{keyDate.window}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted">
                Demo windows, shown as month ranges only — real dates change every year.
              </p>
            </Section>

            <Section id="location" eyebrow="Location" title="Where it is">
              <p className="text-[0.9375rem] leading-relaxed text-ink/90">
                {school.city}, {school.state} ({school.region} India). Nearest airport:{' '}
                {school.nearestAirport}.
              </p>
              <p className="mt-3 text-xs text-muted">
                No map is embedded: it would need a third-party key and would send requests to a
                provider this site does not have a budget for.
              </p>
            </Section>
          </div>

          {/* Rail */}
          <aside aria-label="School summary" className="mt-10 lg:mt-0">
            <div className="lg:sticky lg:top-24">
              <div className="border border-sand bg-white p-5">
                <ProfileFacts school={school} />
                <div className="mt-5 space-y-2">
                  <Button asChild variant="primary" size="md" className="w-full">
                    <Link to={`/enquiry/${school.slug}`}>Send an enquiry</Link>
                  </Button>
                  <CompareToggle slug={school.slug} schoolName={school.name} size="md" className="w-full" />
                  <Button asChild variant="outline" size="md" className="w-full">
                    <Link to={`/schools?state=${encodeURIComponent(school.state)}`}>
                      All schools in {school.state}
                    </Link>
                  </Button>
                </div>
              </div>

              <div className="mt-4 border border-gold-deep/30 bg-gold/5 p-5">
                <p className="flex items-center gap-2 font-heading text-sm font-bold text-gold-deep">
                  <Sparkles className="size-4" aria-hidden="true" />
                  Demo data
                </p>
                <p className="mt-2 text-xs leading-relaxed text-ink/80">
                  This is a fictional sample listing. No reviews, ratings,
                  verification badges or outcome statistics are shown, because this project has no
                  source for them.
                </p>
              </div>
            </div>
          </aside>
        </div>

        {nearby.length > 0 ? (
          <section aria-labelledby="nearby-heading" className="mt-14 border-t border-sand pt-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow text-gold-deep">Also in {school.state}</p>
                <h2 id="nearby-heading" className="display-2 mt-2 text-[1.5rem]">
                  Other schools in this state
                </h2>
              </div>
              <Link to="/schools" className="link-quiet inline-flex items-center gap-1.5 text-sm">
                All schools
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <ul className="mt-6 grid list-none gap-5 sm:grid-cols-2">
              {nearby.map((candidate) => (
                <li key={candidate.slug}>
                  <SchoolCard school={candidate} className="h-full" />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </>
  )
}
