import { ArrowRight, Compass, Search } from "lucide-react";
import { useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SchoolCard } from "@/components/SchoolCard";
import { Reveal } from "@/components/Reveal";
import { Aurora } from "@/components/motion/Aurora";
import { DotField } from "@/components/motion/DotField";
import { Doodle } from "@/components/motion/Doodle";
import { Flipbook } from "@/components/motion/Flipbook";
import { IsoScene } from "@/components/motion/IsoScene";
import { LineRule } from "@/components/motion/LineRule";
import { MixedMediaStrip } from "@/components/motion/MixedMediaStrip";
import { MorphBlob } from "@/components/motion/MorphBlob";
import { KineticHeadline } from "@/components/motion/KineticHeadline";
import { MeshGradient } from "@/components/motion/MeshGradient";
import { SchoolTicker } from "@/components/motion/SchoolTicker";
import { WebGLAmbient } from "@/components/motion/WebGLAmbient";
import { CountUp } from "@/components/motion/CountUp";
import { JourneyStory } from "@/components/motion/JourneyStory";
import { Magnetic } from "@/components/motion/Magnetic";
import { Parallax, ParallaxDecor } from "@/components/motion/Parallax";
import { SelfDraw } from "@/components/motion/SelfDraw";
import { SplitHeading } from "@/components/motion/SplitHeading";
import { TiltCard } from "@/components/motion/TiltCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PRODUCT_TAGLINE } from "@/lib/brand";
import { SCHOOLS } from "@/data/schools";
import {
  EMPTY_FILTERS,
  filtersToParams,
  type SchoolFilters,
} from "@/lib/filters";
import { formatFeeRange } from "@/lib/format";
import { useDocumentTitle } from "@/lib/useDocumentTitle";
import type { Board, BoardingType, Gender } from "@/types/school";

/** Builds a real, filter-driven link so the chips below actually filter. */
function schoolsHref(patch: Partial<SchoolFilters>): string {
  const params = filtersToParams({ ...EMPTY_FILTERS, ...patch });
  const query = params.toString();
  return query ? `/schools?${query}` : "/schools";
}

const ROLES = [
  {
    name: "Parents",
    body: "Search, compare and enquire without creating an account just to look. An account is only needed to track enquiries.",
    phase: "Live: search, compare, enquire, track",
  },
  {
    name: "School partners",
    body: "A partner account sees enquiries for its own school only — enforced in the database, not just hidden in the interface.",
    phase: "Live: lead board and status changes",
  },
  {
    name: "Education agents",
    body: "Agents see the families they referred and can add a note to a lead, so a recommendation has a record behind it.",
    phase: "Live: assigned leads, notes, matching",
  },
  {
    name: "Administrators",
    body: "Read access to every school and enquiry, plus the demo accounts. Deliberately narrow: admin is not a superuser by default.",
    phase: "Live: read-only oversight",
  },
] as const;

export function HomePage() {
  useDocumentTitle("Find a boarding school with fewer guesses");
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const data = useMemo(() => {
    const boards = new Set<string>();
    const cities = new Set<string>();
    for (const school of SCHOOLS) {
      for (const boardName of school.boards) boards.add(boardName);
      cities.add(school.city);
    }
    const fees = SCHOOLS.flatMap((school) => [
      school.annualFeeMin,
      school.annualFeeMax,
    ]);
    return {
      schools: SCHOOLS.length,
      boards: boards.size,
      cities: cities.size,
      minFee: Math.min(...fees),
      maxFee: Math.max(...fees),
      byBoard: [...boards].map((name) => ({
        name: name as Board,
        count: SCHOOLS.filter((school) => school.boards.includes(name as Board))
          .length,
      })),
    };
  }, []);

  const featured = useMemo(
    () =>
      [
        "kaveri-valley-international-school",
        "anvaya-forest-school",
        "sri-vedanta-vidyalaya",
      ]
        .map((slug) => SCHOOLS.find((school) => school.slug === slug))
        .filter((school) => school !== undefined),
    [],
  );

  const lead = featured[0];

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(
      trimmed === "" ? "/schools" : `/schools?q=${encodeURIComponent(trimmed)}`,
    );
  }

  return (
    <>
      {/* Hero */}
      <section className="on-dark relative isolate overflow-hidden bg-navy text-ivory">
        {/*
          Four layers, cheapest first. The gradient and the dot lattice are CSS,
          the aurora is CSS transform, and the point field is the only WebGL on
          the site — loaded lazily, stopped when the tab is hidden, and absent
          entirely when motion is off. Every one of them is aria-hidden, so the
          hero reads as one sentence to a screen reader.
        */}
        <MeshGradient className="opacity-90" />
        <DotField className="text-ivory" opacity={0.13} />
        <Aurora liquid />
        {/* Two small morphing silhouettes: the only continuous shape change on
            the page, well behind the text and hidden from the tree. */}
        <MorphBlob className="-right-10 top-24 hidden size-40 sm:block" duration={16} />
        <MorphBlob className="-left-16 bottom-10 hidden size-28 sm:block" tone="lilac" duration={21} />
        <WebGLAmbient className="hidden sm:block" />
        <ParallaxDecor
          distance={90}
          className="absolute inset-x-0 -bottom-24 hidden lg:block"
        >
          <SelfDraw
            d="M0 120 C 180 40, 360 200, 560 90 S 900 10, 1180 110"
            viewBox="0 0 1180 220"
            tone="gold"
            duration={1.8}
            className="h-56 opacity-40"
          />
        </ParallaxDecor>
        <div className="wrap relative grid gap-14 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-24">
          <div>
            <p className="eyebrow flex items-center gap-2 text-gold">
              <span
                className="inline-block h-px w-8 bg-gold"
                aria-hidden="true"
              />
              {PRODUCT_TAGLINE} · India
            </p>
            <KineticHeadline
              className="display-1 mt-5 text-ivory"
              delay={0.05}
              parts={[
                { text: "Choose a boarding school" },
                {
                  text: "with fewer guesses.",
                  className: "text-mist",
                  accent: true,
                },
              ]}
            />
            {/* A doodle underline, drawn by hand into the page after the words land. */}
            <Doodle
              kind="underline"
              delay={520}
              className="mt-1 h-4 w-40 text-gold sm:w-56"
              viewBox="0 0 360 40"
            />
            <p className="lede mt-6 max-w-xl text-mist">
              One place to search boarding schools by the things that decide it
              — board, boarding type, grades offered and an honest fee band —
              then compare three side by side before you speak to anyone.
            </p>

            <form
              onSubmit={handleSearch}
              className="mt-8 max-w-xl"
              role="search"
            >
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
                <Magnetic strength={6} className="sm:w-auto">
                  <Button
                    type="submit"
                    variant="onDark"
                    size="lg"
                    className="w-full sm:w-auto"
                  >
                    <Search aria-hidden="true" />
                    Search
                  </Button>
                </Magnetic>
              </div>
            </form>

            <div className="mt-6">
              <p className="text-xs uppercase tracking-wide text-mist">
                Popular starting points
              </p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {[
                  {
                    label: "IB schools",
                    href: schoolsHref({ boards: ["IB"] }),
                  },
                  {
                    label: "Girls' schools",
                    href: schoolsHref({
                      genders: ["Girls' school"] as Gender[],
                    }),
                  },
                  {
                    label: "Full boarding",
                    href: schoolsHref({
                      boardingTypes: ["Full boarding"] as BoardingType[],
                    }),
                  },
                  {
                    label: "Under ₹3 lakh",
                    href: schoolsHref({ feeBand: "under-3" }),
                  },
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
          <Parallax distance={24}>
            <aside className="border border-ivory/20 bg-navy-deep/40 p-6 lg:p-8">
              <div className="flex items-center justify-between">
                <h2 className="eyebrow text-gold">This demo dataset</h2>
                {/*
                A six-frame flipbook of a school run, stepped rather than faded.
                It is decoration for the heading it sits beside, so the button
                label tells a screen reader what it is and the frames themselves
                are hidden from it.
              */}
                <Flipbook
                  className="h-11 w-16 text-gold"
                  label="A school run, drawn frame by frame"
                  duration={1560}
                />
              </div>
              <dl className="mt-6 divide-y divide-ivory/15">
                {[
                  { label: "Fictional schools", value: String(data.schools) },
                  { label: "Boards represented", value: String(data.boards) },
                  { label: "Cities", value: String(data.cities) },
                  {
                    label: "Annual fee range",
                    value: formatFeeRange(data.minFee, data.maxFee).replace(
                      " / year",
                      "",
                    ),
                  },
                ].map((row, rowIndex) => (
                  <div
                    key={row.label}
                    className="stopmo-step flex items-baseline justify-between gap-4 py-3"
                    style={
                      {
                        "--stopmo-delay": `${rowIndex * 140}ms`,
                      } as CSSProperties
                    }
                  >
                    <dt className="text-sm text-mist">{row.label}</dt>
                    <dd className="font-heading text-lg font-bold text-ivory">
                      {/^\d+$/.test(row.value) ? (
                        <CountUp value={Number(row.value)} />
                      ) : (
                        row.value
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 border-t border-ivory/15 pt-4 text-xs leading-relaxed text-mist">
                Nothing here is a real school. No ratings, reviews, placement
                figures or verification badges are shown anywhere on this site —
                there is no source for them.
              </p>
            </aside>
          </Parallax>
        </div>
      </section>

      {/* How it works */}
      <section className="wrap py-16 sm:py-20" aria-labelledby="how-heading">
        <Reveal className="relative">
          <IsoScene className="pointer-events-none absolute -right-4 -top-16 hidden h-44 w-64 opacity-90 lg:block" />
          <p className="eyebrow text-gold-deep">How this works</p>
          <SplitHeading
            as="h2"
            className="display-2 mt-3 max-w-2xl"
            parts={[
              { text: "Five steps, and no enquiry" },
              { text: "leaves the building", className: "text-forest" },
              { text: "until it is saved" },
            ]}
          />
          <SelfDraw
            d="M0 6 H 320"
            viewBox="0 0 320 12"
            className="mt-5 h-2 w-56"
            tone="gold"
            duration={0.9}
          />
        </Reveal>
        <JourneyStory />
      </section>

      <SchoolTicker />

      {/* Browse by board */}
      <section
        className="border-y border-sand bg-ivory-deep py-12"
        aria-labelledby="board-heading"
      >
        <div className="wrap">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow text-gold-deep">Start with a syllabus</p>
              <h2 id="board-heading" className="display-2 mt-3">
                Browse by board
              </h2>
              <LineRule className="mt-3 w-24 text-gold" />
            </div>
            <Link
              to="/schools"
              className="link-quiet icon-draw inline-flex items-center gap-1.5 text-sm font-medium"
            >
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
                    <span className="font-heading font-semibold text-navy">
                      {board.name}
                    </span>
                    <span className="text-xs text-muted">
                      {board.count} {board.count === 1 ? "school" : "schools"}
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      </section>

      {/* Featured */}
      <section
        className="wrap py-16 sm:py-20"
        aria-labelledby="featured-heading"
      >
        <Reveal>
          <p className="eyebrow text-gold-deep">From the demo set</p>
          <h2 id="featured-heading" className="display-2 mt-3">
            Three very different schools
          </h2>
          <p className="mt-3 max-w-2xl text-[0.9375rem] text-muted">
            Included to show the range: an international campus school, a young
            forest school and the cheapest boarding option in the set. Same
            interface, very different families.
          </p>
        </Reveal>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((school, index) => (
            <Reveal key={school.slug} delay={index * 0.05}>
              <TiltCard className="h-full">
                <SchoolCard school={school} className="h-full" />
              </TiltCard>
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
      <section
        className="border-t border-sand bg-white py-16 sm:py-20"
        aria-labelledby="roles-heading"
      >
        <div className="wrap">
          <Reveal>
            <p className="eyebrow text-gold-deep">Where this is going</p>
            <h2 id="roles-heading" className="display-2 mt-3 max-w-2xl">
              Four kinds of user, four different views of one enquiry
            </h2>
            <p className="mt-3 max-w-2xl text-[0.9375rem] text-muted">
              Sign-in, enquiries and all four dashboards are built and connected
              to the database. Accounts beyond the demo set are not open yet,
              and nothing on this page pretends otherwise.
            </p>
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {ROLES.map((role, index) => (
              <Reveal
                key={role.name}
                delay={index * 0.04}
                className="border-t-2 border-navy/15 pt-5"
              >
                <h3 className="display-3">{role.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {role.body}
                </p>
                <p className="eyebrow mt-4 text-[0.625rem] text-gold-deep">
                  {role.phase}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="wrap pb-4 pt-16 sm:pt-20">
        <div className="mb-12 grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          {lead ? (
            <MixedMediaStrip
              school={lead}
              caption={`${lead.city}, ${lead.state} — the kind of campus these listings describe`}
              className="mx-auto max-w-md lg:mx-0"
            />
          ) : null}
          <div>
            <p className="eyebrow text-gold-deep">Mixed media</p>
            <h2 className="display-2 mt-3 max-w-xl">
              Photograph, line, type — one caption that never overclaims
            </h2>
            <p className="lede mt-4 max-w-xl text-muted">
              The picture is illustrative, the drawing is decoration, and the caption says which is
              which. That is the whole design principle behind this page, applied to an image.
            </p>
          </div>
        </div>
        <div className="relative isolate overflow-hidden border border-sand bg-ivory-deep px-6 py-10 sm:px-10 sm:py-12">
          <Aurora tone="light" className="-z-10" />
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Compass className="size-6 text-gold-deep" aria-hidden="true" />
              <h2 className="display-2 mt-4 max-w-xl">
                Start with a shortlist, not a brochure
              </h2>
              <p className="mt-3 max-w-xl text-[0.9375rem] text-muted">
                Filter down to three schools, compare them on facts, and only
                then pick up the phone.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Magnetic strength={5}>
                <Button asChild size="lg">
                  <Link to="/schools">Find schools</Link>
                </Button>
              </Magnetic>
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
  );
}
