# Replacing the demo dataset with real listings

The twelve schools in the app are fictional on purpose, and every place that says so is listed below
so the swap can be done in one pass. This file is the checklist, not a promise: **nothing here has been
done yet**, because no real school data has been supplied or verified.

## 1. What the app needs per school

`src/types/school.ts` defines the shape. One record per school, and the type is strict — a missing
field is a compile error rather than a blank space on a profile:

| Field | Type | Notes |
| --- | --- | --- |
| `slug` | `string` | URL segment. Used by the router, the sitemap and the prerenderer; changing one breaks its old URL unless a redirect is added |
| `name`, `city`, `state` | `string` | Shown on the card, the profile and every share link |
| `region` | `'North' \| 'South' \| 'East' \| 'West'` | Filter facet |
| `boardingType` | `'Full boarding' \| 'Weekly boarding' \| 'Day & boarding'` | Filter facet |
| `gender` | `'Co-educational' \| "Girls' school" \| "Boys' school"` | Filter facet |
| `boards` | `Board[]` | `CBSE`, `ICSE`, `IB`, `Cambridge International`, `State Board` |
| `gradesFrom`, `gradesTo` | `number` | 1–12 |
| `annualFeeMin`, `annualFeeMax` | `number` | Rupees per year. A range, not a single figure, because schools publish bands |
| `foundedYear`, `campusAcres`, `maxClassSize`, `studentTeacherRatio` | `number` / `string` | Profile facts |
| `scholarships` | `boolean` | Filter facet |
| `languages`, `facilities`, `highlights`, `keyDates`, `admissionNote` | arrays / `string` | Profile body |

`isDemo` is part of the type, so no component can forget to label a record. Setting it to `false` is
what removes the badge — it is one field per school, not a global flag.

## 2. Where the demo labels live

Search for `isDemo` and `SAMPLE_DATA_NOTICE`; these are all of them today:

| File | What it says |
| --- | --- |
| `src/lib/constants.ts` | `SAMPLE_DATA_NOTICE` (about the data) and `NON_AFFILIATION_NOTICE` (about the site's relationship to the schools it lists) |
| `src/components/layout/SiteLayout.tsx` | the demo strip above the header |
| `src/components/layout/SiteFooter.tsx` | the footer notice |
| `src/components/SchoolCard.tsx`, `pages/SchoolProfilePage.tsx`, `pages/ComparePage.tsx`, `pages/QuizPage.tsx`, `pages/ParentEnquiryPage.tsx` | `Badge variant="demo"` "Demo data" at the point of use |
| `src/pages/AboutPage.tsx` | the "everything here is fictional" section, the "not built yet" list |
| `src/pages/HomePage.tsx` | "This demo dataset" panel and its footnote |
| `src/lib/seo.ts` | the description prefix used in titles and structured data |
| `src/components/motion/journeySteps.ts` | the "Fictional demo schools only" note on step 1 |

## 3. What has to be true before any of that is removed

Not a formality — this is the difference between a directory and a liability:

1. **A source per school.** The school's own site, or an official affiliation list, with the URL and
   the date it was read. "Found on the internet" is not a source.
2. **A verification date per school.** Fees and admission windows change yearly; a listing that was
   right in 2026 is wrong by 2027.
3. **A named person accountable for the record.** Any directory of real institutions needs somebody
   who answers for what it says.
4. **A correction route.** An address a school can write to and get a field fixed. The About page
   should say how long that takes.
5. **No invented numbers, still.** Ratings, reviews, placement percentages and pass rates stay out
   unless a school publishes them and says where — that rule does not change with real data.

Until all five hold, the badges stay. A prototype that admits what it is gets forgiven; a "live"
directory with invented fees does not.

## 4. The mechanics of the swap

```bash
# 1. Replace the records
$EDITOR src/data/schools.ts

# 2. Prove every consumer still agrees with the data
npm run typecheck && npx vitest run && npm run build

# 3. Look at the pages that read the type directly
#    /, /schools, /schools/:slug, /compare, /quiz
npm run dev
```

The database seed is separate: `npm run seed:schools` regenerates `supabase/migrations/0004_seed_schools.sql`
from the dataset, so a real dataset needs the migrations re-run against the hosted project too.

## 6. The product/data split

The site now describes itself as a product and describes its listings as sample data. Those are two
different sentences in two different places, and they are edited separately:

| Runs about | Example | Where | Comes off when |
| --- | --- | --- | --- |
| The **product** | "Boarding school discovery and admissions in one place…" | `AboutPage`, `seo.ts`, footer, `index.html` | never — this is just what the site is |
| The **data** | "Demo data", "Every school, fee and person listed here is fictional sample data" | `SAMPLE_DATA_NOTICE`, `SchoolCard` badge, profile badge, compare and quiz notices, journey step notes | a listing has a `sourceUrl`, a `verifiedOn` date and an accountable `verifiedBy` |

What deliberately did **not** change: no listing lost its demo badge, and the non-affiliation notice
stayed, because listing a real school by name must never read as endorsement. "Prototype" was
removed only where it described the product; every sentence that says the *schools* are invented is
still there, in the same places, with the same meaning.
