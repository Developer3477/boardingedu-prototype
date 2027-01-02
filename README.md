# Global Boardings

**Discover. Compare. Belong.**

A boarding-school discovery and admissions platform, built as a Web Developer interview assignment.
The product name changed to Global Boardings in Stage 1 of the rebrand; the repository, the Vercel
hostname, the Supabase project reference and every `VITE_*` variable kept their original names,
because those are addresses rather than branding (see [docs/brand.md](./docs/brand.md)).

Not affiliated with, endorsed by or connected to any school, school group or agency mentioned here.

- **Canonical site:** https://boardingedu-prototype-five.vercel.app/ (Vercel, indexed, real rewrites)
- **Mirror:** https://developer3477.github.io/boardingedu-prototype/ (noindex, kept live as a backup)
- **Docs:** [requirements](./docs/requirements.md) · [design](./docs/design.md) ·
  [brand](./docs/brand.md) · [images](./docs/images.md) · [test plan](./docs/test-plan.md) ·
  [mobile audit](./docs/mobile-audit.md) · [hyper-dynamic layer](./docs/hyper-dynamic.md) ·
  [theme](./docs/theme.md) · [pre-share verification](./docs/public-release.md) ·
  [deployment](./docs/deployment.md) ·
  [maintenance](./docs/maintenance.md) · [phase plan](./PLAN.md)

> **All school data in this repository is fictional.** Names, cities, fees, dates and facilities were
> invented so the interface can be demonstrated without copying any real school. Every listing is
> labelled as demo data where it appears. The project deliberately contains **no** reviews, ratings,
> testimonials, placement statistics or verification badges: there is no source for them, and
> inventing them would defeat the point of an admissions tool.

**Where the build stands:** phases 1–5 are built and tested here; phase 6 (documentation, CI file and
this report) is what you are reading. What has *not* been verified is listed, without hedging, under
[What has not been verified](#what-has-not-been-verified).

---

## What works

### Public, no account, no backend

| Route | What it does |
|---|---|
| `/` | Editorial home page, opening sequence (once per session, skippable), search entry, scroll-driven admission journey, board shortcuts, sample schools, role overview. |
| `/schools` | Search and filter 11 fictional schools by board, boarding type, gender, state, annual fee band, classes offered and scholarships, sorted by fee, name or year founded. Filters live in the URL. |
| `/schools/:slug` | Full profile: fees, grades, boards, campus life, facilities, admissions note, key dates, location, plus a working **Send an enquiry** button. |
| `/quiz` | *Find my school* (“Get matched free”): class, boarding, fee ceiling, board, school type, state and class size, plus four priorities — every school scored on the same rules, each result listing the facts that earned it points and the ones that cost it. Answers live in the URL; the results carry a photograph, a compare toggle and a direct enquiry link, and the top three can be sent to the compare table in one click. |
| `/compare` | Up to three schools in one table, a sticky header, no sideways scrolling at 320px, and a shareable link that reopens the same comparison. |
| `/about` | What this is, what works, what does not, privacy, stack. |
| anything else | A real 404 page. |

### Accounts and roles (Supabase)

| Route | What it does |
|---|---|
| `/signin`, `/signup`, `/forgot-password`, `/reset-password` | Email + password with the **PKCE** flow. Sign-up creates **parents only**. Each page explains itself instead of showing a dead form when the build has no Supabase configuration. |
| `/app` | Signed-in account page: role, name, phone and city (really saved), and the link into your area. |
| `/enquiry/:schoolSlug` | The enquiry form. Signed-in parents only: it carries a child's name, and the database refuses the insert from any other role. |
| `/app/parent`, `/app/parent/enquiries/:id` | A parent's own enquiries with status, plus one enquiry as a timeline of status changes. Staff notes are never sent to a parent by the database. |
| `/app/school` | Lead board by status for that school, with the next step on each card, agent assignment and notes. |
| `/app/agent` | The leads assigned to that agent, with status changes and notes (no reassignment), plus a link to the quiz to score schools for a family. |
| `/app/admin` | Every enquiry, counts by status, read-only, plus the link to the institute queue. |
| `/app/admin/institutes` | Institute registration requests: contact details, the decision (`new` → `reviewing` → `approved`/`declined`) and the note the school reads back. Approval records a decision; it creates no account. |
| `/register-institute` | A school office asks to be listed, or to claim a listing. Signed in only; the request is reviewed by a person. See [`docs/institute-registration.md`](./docs/institute-registration.md). |
| `/app/leads/:id` | One lead: forward-only status actions, agent picker (school/admin), internal notes, full timeline. |

### Cross-cutting

- **Prerendered public pages.** The build writes real HTML for every public route with its own title,
  description, canonical, social tags and JSON-LD, plus `sitemap.xml` and `robots.txt`. Deep links
  work on both hosts; `404.html` is the app shell GitHub Pages needs.
- **Path routing** (`BrowserRouter`) with the deploy base as the router basename, so one build serves
  a domain root and a repo sub-folder.
- **Motion as decoration only:** an opening sequence under two seconds that runs once per session and
  can be skipped, a scroll-linked journey story, section reveals, and a card-plate → profile-plate
  view transition. Reduced motion turns all of it off; no content depends on it.
- **Share links** for the compare list and for quiz answers — the payload is slugs and answers, never
  personal detail.
- **Honest empty and error states** everywhere data is loaded, including "removing *this* filter would
  show 4 schools".
- Skip link, semantic landmarks, one `<h1>` per page, labelled controls, `aria-live` result counts,
  visible focus, measured contrast.

## What has not been verified

Stated plainly, because a prototype that pretends otherwise is useless:

- **No browser session has been driven through `/signin` → `/app/*`.** The build sandbox has no
  browser and no route to Supabase, so the UI half of the signed-in flow is unproven. The database
  half is not: `0001`–`0007` are applied to the hosted project, and the policies were exercised
  there by impersonating each role (see [test plan](./docs/test-plan.md) §6). What is left is
  somebody typing the demo password into the real form.
- **Playwright runs in CI, not on this machine.** The sandbox cannot download browsers
  (`npx playwright install chromium` fails), so every e2e result quoted here comes from the GitHub
  Actions job — currently green on both projects, Desktop Chrome and Pixel 7.
- **No `og:image`** — there is no designed social image yet, and pointing at the favicon would be
  dishonest.
- **Not audited with a real screen reader or Lighthouse.** Contrast and focus were checked by hand.
- **No email template customisation:** Supabase's default wording is used.
- **Compare is per browser.** It is shareable by link, but not stored on an account.
- **No school photographs and no map embed**, on purpose: stock photography of real campuses would
  misrepresent fictional schools, and a map needs a third-party key.

---

## Database

Seven SQL files in [`supabase/migrations/`](./supabase/migrations), run by hand in the Supabase SQL
Editor, in order:

| File | What it creates |
|---|---|
| `0001_schema.sql` | `private` schema, the four roles (`parent`, `school`, `agent`, `admin`), seven tables |
| `0002_helpers.sql` | helper functions, safety triggers, four RPCs (`set_enquiry_status`, `assign_enquiry`, `list_active_agents`, `get_enquiry_detail`) |
| `0003_rls.sql` | grants and row-level security policies |
| `0004_seed_schools.sql` | the 11 fictional demo schools, generated from `src/data/schools.ts` |
| `0005_agent_lifecycle.sql` | deleting an agent account works and leaves an honest trail; a deactivated agent loses their leads; a parent can follow their enquiry's status history but never read internal notes |
| `0006_enquiry_queries.sql` | `list_enquiries()` and `enquiry_status_counts()` — the read models the dashboards use, filtered through the same access rule as the policies |
| `0007_institute_registration.sql` | `institute_applications` and `application_status`: a school asks to be listed or to claim a listing, an administrator records the decision, and **no account is created** — see [`docs/institute-registration.md`](./docs/institute-registration.md) |

Two defences back every rule: `GRANT` decides which **columns** a role may write, and RLS decides
which **rows**. `enquiries.status` has no `UPDATE` grant at all — the only route to it is an RPC that
checks access, enforces a forward-only flow and writes an audit event. A trigger refuses any change to
`profiles.role`, so nobody can promote themselves.

Verify the rules without a database server:

```bash
npm ci                      # PGlite is a devDependency, so nothing else to install
npm run verify:migrations
```

It applies all seven files in order, re-runs them to prove they are re-runnable, and checks **95
access rules** across six simulated accounts. Last run: **95 passed, 0 failed.**

Regenerate the seed after editing the demo dataset:

```bash
npm run seed:schools
```

Step-by-step setup, the four demo accounts and the permission table are in
[`supabase/README.md`](./supabase/README.md). Nothing in this repository contains a password or a
`service_role` key; the browser only ever holds the project URL and the publishable key.

## Run it locally

```bash
cp .env.example .env      # optional: URL + anon key. Leave empty to run without Supabase.
npm ci
npm run dev               # http://localhost:5174/boardingedu-prototype/
```

With no `.env` the public site is fully usable and every account screen says accounts are switched
off. That is a supported state, not a broken one.

| Script | What it does |
|---|---|
| `npm run dev` | Dev server on the Pages base path |
| `npm run build` | `tsc --noEmit`, client build, SSR bundle, prerender, mirror script |
| `npm run preview` | Serve `dist/` |
| `npm test` | Vitest: unit and component tests |
| `npm run test:e2e` | Playwright (needs `npx playwright install`) |
| `npm run typecheck` | Strict TypeScript |
| `npm run lint` | ESLint: React hooks, accessibility, and the runtime bug classes `tsc` cannot see |
| `npm run verify:migrations` | The 95 SQL access rules in `pglite` |
| `npm run seed:schools` | Regenerate `0004` from the TypeScript dataset |

## Test coverage so far

`npx vitest run` → **305 passed / 40 files**, 0 failed. `npm run verify:migrations` → **95 passed, 0
failed**. `npm run build` → prerendered 16 pages + `404.html` + `sitemap.xml` + `robots.txt`.

| Area | Where |
|---|---|
| Filters, sorting, URL round-trip, the "which filter costs you results" logic | `src/lib/filters.test.ts`, `src/pages/SchoolsPage.test.tsx` |
| Compare list, storage, share links, shared-link seeding | `src/lib/compare.test.ts`, `src/pages/SchoolProfileCompare.test.tsx` |
| Rule-based matching and quiz URL round-trip | `src/lib/match.test.ts`, `src/lib/matchUrl.test.ts` |
| Quiz page behaviour | `src/pages/QuizPage.test.tsx` |
| Enquiry types, status workflow, timeline, lead board | `src/types/enquiry.test.ts`, `src/components/enquiry/*.test.tsx` |
| Matching page: the plate (photograph, 404 fallback, no-photograph fallback), the photograph files themselves, the new state and class-size answers, the URL round-trip, and the results actions | `src/components/SchoolPlate.test.tsx`, `src/lib/media.test.ts`, `src/lib/match.test.ts`, `src/lib/matchUrl.test.ts`, `src/pages/QuizPage.test.tsx` |
| Institute registration: field rules, the insert, the claim branch, the admin decision, the signed-out state | `src/lib/instituteApplications.test.ts`, `src/pages/InstituteRegister*.test.tsx`, `src/pages/InstituteRequests.test.tsx` |
| Auth messages, redirect URLs, form states, "no Supabase" states | `src/lib/authMessages.test.ts`, `src/pages/SignInSubmit.test.tsx`, `src/pages/Accounts.test.tsx` |
| SEO: unique titles, canonicals, noindex, escaping, no rating claims | `src/lib/seo.test.ts` |
| Motion: opening sequence, reduced motion, view transitions | `src/components/motion/OpeningSequence.test.tsx`, `src/lib/viewTransition.test.ts` |
| Clipboard fallback | `src/components/CopyLinkButton.test.tsx` |
| App shell, layout, 404 | `src/App.test.tsx` |

Full detail, including what was *not* run and why, is in [`docs/test-plan.md`](./docs/test-plan.md).

The browser-level suite is Playwright, in four projects (`chromium`, `mobile`,
`motion-on`, `mobile-viewports`) — **67 checks in CI**. The last of those drives
eight phone sizes from 320×568 to 768×1024 and is the reason the mobile report
claims what it claims; see [`docs/mobile-audit.md`](./docs/mobile-audit.md) for
what was measured, what was found, and what is still untested (no human has
looked at the site on a phone — there is no browser in the build sandbox).

## Project structure

```
src/
  pages/            one file per route
  components/       layout, enquiry UI, motion, UI primitives
  lib/              pure logic: filters, compare, match, seo, auth, enquiries
  data/schools.ts   the fictional dataset — the only source of school facts
  prerender/        eager route list used by the prerenderer
supabase/migrations 0001 → 0007
scripts/            prerender, mirror noindex, migration verifier, school seed
e2e/                Playwright specs (run in CI, both viewports)
docs/               requirements, design, test plan, deployment, maintenance, workflow copies
```

## Deployment

Vercel is canonical; GitHub Pages is a noindex mirror of the same build. The differences are three
build variables:

| | Vercel | GitHub Pages |
|---|---|---|
| `VITE_BASE_PATH` | `/` | `/boardingedu-prototype/` |
| `VITE_NOINDEX` | unset (base `/` already means canonical) | inferred `1`; set it explicitly to be safe |
| Deep app links | `vercel.json` rewrites to `app.html` | `404.html` shell boots the router |

`VITE_SITE_ORIGIN` must be the canonical origin on both builds, because it is written into the
canonical tags and the sitemap.

**Live now:** https://boardingedu-prototype-five.vercel.app/ is serving `main`, and
https://developer3477.github.io/boardingedu-prototype/ is the noindex mirror of the same commit.

**Workflow files:** both are running in the repository —
[`ci.yml`](./docs/workflows/ci.yml) and [`deploy.yml`](./docs/workflows/deploy.yml).
CI currently runs typecheck, tests, migration verification and the build, then Playwright in both
motion modes.

**One step is pending a human paste.** `npm run lint` is not in the live CI yet: the App that pushes
this branch has no `workflows` permission, so `.github/workflows/` can only be changed by hand.
[`docs/workflows/ci.yml`](./docs/workflows/ci.yml) is the paste source and carries the ready-made
`ESLint` job — `cp docs/workflows/ci.yml .github/workflows/ci.yml` and lint becomes a gate. Lint runs
locally today and found real defects (see [test plan](./docs/test-plan.md));
`src/lib/workflowsDoc.test.ts` fails if the paste source drops it or falls behind the live file. This
paragraph exists because an earlier version of this README claimed lint already ran in CI, which was
not true.

Auth redirect URLs must be updated in Supabase for path routing; the full list is in
[`docs/deployment.md`](./docs/deployment.md) §4. In short: `https://<canonical>/reset-password` and
`https://<canonical>/app`, plus the localhost equivalents.

## Design and accessibility decisions

- **Palette:** navy `#142B45`, forest `#1E6653`, ivory `#F8F7F2`, gold `#C49B58` used sparingly, ink
  `#202C39`. Manrope headings, Inter body.
- **No glassmorphism, no purple gradients, no stock photography.** School "plates" are geometric
  illustrations drawn in the palette, bleeding past every edge and scaled with `xMidYMid slice`, so
  the same artwork fills a 56px compare thumbnail and a 176px profile header.
- **Motion is decoration.** Every animation has a reduced-motion path, and the journey story is a
  plain ordered list when motion is off.
- **Copy never sells.** No "top", "best", "rated" or "verified" language, because none of it can be
  supported by a fictional dataset.

## Roadmap

| Phase | State |
|---|---|
| 1 — Public site | Done: directory, profiles, compare, about, 404 |
| 2 — Schema, accounts, roles, RLS | Done: seven migrations, PKCE auth, four roles |
| 3 — Enquiries and dashboards | Done: enquiry form, parent/school/admin dashboards, status trail and notes |
| 4 — Agents and recommendations | Done: agent dashboard, rule-based matching quiz with explained scores, shareable compare links |
| 5 — Stand out and ship | Done: motion, path routing, prerendered pages, SEO, shareable links |
| 6 — QA and documentation | This pass: `docs/`, CI file, final QA run |

Deliberately cut, and listed so their absence is a decision: real school data, ratings and reviews,
agent commissions, notifications by email or SMS, payments, document upload, i18n, dark mode, an
`og:image`, and a map embed.

## Credits

Built with React, Vite, TypeScript, Tailwind, Radix primitives, Motion, Lucide, Supabase and Vitest.
Fonts: Manrope and Inter (SIL Open Font License). No third-party layout, copy or code was copied from
any other admissions site.
