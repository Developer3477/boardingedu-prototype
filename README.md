# BoardingEdu One

A boarding-school discovery and admissions prototype, built as a Web Developer interview
assignment. **Working name only** — not an official BoardingEdu product, and not affiliated with,
endorsed by, or connected to BoardingEdu or any school mentioned here.

- **Live site:** https://developer3477.github.io/boardingedu-prototype/
- **Phase plan:** [PLAN.md](./PLAN.md)
- **Status:** Phase 1 of 5 complete — public site (search, profiles, compare).

> **All school data in this repository is fictional.** Names, cities, fees, dates and facilities were
> invented so the interface can be demonstrated without copying any real school. Every listing is
> labelled as demo data where it appears. The project deliberately contains **no** reviews, ratings,
> testimonials, placement statistics or verification badges: there is no source for them, and
> inventing them would defeat the point of an admissions tool.

---

## What works today (Phase 1)

| Route | What it does |
|---|---|
| `/` | Editorial home page: search entry, how the flow works, board shortcuts, three sample schools, role overview. |
| `/schools` | Search and filter 11 fictional schools by board, boarding type, gender, state, annual fee band, class offered and scholarships. Sort by fee, name or year founded. |
| `/schools/:slug` | Full profile: fees, grades, boards, campus life, facilities, admissions notes, key dates, location. |
| `/compare` | Compare up to three schools in a single responsive table: a sticky header keeps the school names on screen while you read down, and three schools fit a 320px phone without sideways scrolling. |
| `/about` | What this is, what works, what does not, privacy, stack. |
| anything else | A real 404 page. |

Also working:

- Every filter, sort and chip is reflected in the URL (`#/schools?board=IB&fee=under-3`), so a
  filtered view can be shared, refreshed or bookmarked.
- The compare list persists in `localStorage` and syncs across tabs.
- An empty result set names the filters that are actually on, works out which single filter is costing the most results, and offers to remove exactly that one ("Removing the fee filter (₹3–5 lakh) would show 4 schools").
- Mobile navigation, filter sheet and dialog are keyboard accessible and trap focus (Radix).
- Skip link, semantic landmarks, one `<h1>` per page, labelled controls, `aria-live` result counts,
  `prefers-reduced-motion` support, and colour contrast that was measured rather than assumed.

## What does **not** work yet

Stated plainly, because a prototype that pretends otherwise is useless:

- **No accounts, sign-in or password reset in the app yet.** The database side of Phase 2 is written
  (see [Database](#database-phase-2)); the browser-side auth pages are the next step.
- **No admission enquiry form, no dashboards** for parents, schools, agents or admins. Phase 3–4.
- **The SQL migrations have not been run on the live Supabase project yet** — that is a manual step the
  project owner performs (instructions below). Until then the public directory still reads from a typed
  TypeScript module, which is also why the public site works with no backend at all.
- **No Playwright end-to-end suite and no security review yet.** Phase 5.
- Compare is per-browser only; it is not saved to an account.
- No school photographs are used. Each school gets a full-bleed geometric "plate" drawn in the brand
  palette (colonnade, jaali lattice, terraces, lake, river), because inventing campus photography for
  fictional schools would be dishonest. Plates are drawn to bleed past every edge and scaled with
  `xMidYMid slice`, so the same artwork fills a 56px compare thumb and a 176px profile header without
  letterboxing or stretched shapes.
- No embedded map: it would require a third-party key and an external request.
- Only 11 demo schools, and only the facts a demo can honestly state.
- Not yet audited with a real screen reader.

---

## Database (Phase 2)

The whole schema is four SQL files in [`supabase/migrations/`](./supabase/migrations), written to be
run by hand in the Supabase SQL Editor, in order:

| File | What it creates |
|---|---|
| `0001_schema.sql` | `private` schema, the four roles (`parent`, `school`, `agent`, `admin`), seven tables |
| `0002_helpers.sql` | helper functions, safety triggers, four RPCs (`set_enquiry_status`, `assign_enquiry`, `list_active_agents`, `get_enquiry_detail`) |
| `0003_rls.sql` | grants and Row Level Security policies |
| `0004_seed_schools.sql` | the 11 fictional demo schools, generated from `src/data/schools.ts` |

Step-by-step instructions, the four-role demo-account setup and the full permission table are in
[`supabase/README.md`](./supabase/README.md). Nothing in this repository contains a password or a
`service_role` key; the frontend only ever holds the project URL and the publishable key.

Two defences back every rule: the `GRANT` decides which **columns** a role may write, and RLS decides
which **rows**. `enquiries.status` has no `UPDATE` grant at all — the only route to it is an RPC that
checks access, enforces a forward-only flow, and writes an audit event. A trigger also refuses any
change to `profiles.role`, so a user cannot promote themselves even if a grant were ever too generous.

SQL cannot be executed against the hosted project from the sandbox this was built in, so the files were
verified against a real Postgres 17 compiled to WebAssembly instead:
`npm install --no-save @electric-sql/pglite && npm run verify:migrations` executes all four files in
order, re-runs them to prove they are re-runnable, and checks 56 access rules across six simulated
accounts (two parents, staff of two different schools, an agent, an admin). Last run: **56 passed, 0
failed.** That is a close imitation of Supabase, not Supabase, so the real project still has to run the
files once.

Regenerate the seed after editing the demo dataset:

```bash
npm run seed:schools
```

## Stack

- **React 19** + **Vite 8**, **TypeScript** in strict mode (`noUncheckedIndexedAccess`,
  `noUnusedLocals`, `verbatimModuleSyntax`).
- **React Router** with **HashRouter** — GitHub Pages serves static files with no rewrite rules, so a
  path-based router would 404 on refresh. This is also why Supabase Auth will use the **PKCE** flow:
  its callback arrives in the query string, not in the URL fragment the router owns.
- **Tailwind CSS 4** with tokens in `src/index.css`; **shadcn/ui**-style components vendored into
  `src/components/ui`.
- **Motion** for entrance animation, always behind `useReducedMotion`.
- **Lucide** icons.
- **Manrope** (headings) and **Inter** (body), self-hosted through `@fontsource-variable` — no Google
  Fonts request at runtime.
- **Vitest** + **Testing Library** for unit and component tests.
- **GitHub Actions** → **GitHub Pages**.
- Planned: **Supabase** (Postgres, Auth, RLS), **Playwright**.

## Run it locally

```bash
npm install
npm run dev       # http://localhost:5173/boardingedu-prototype/
```

The base path is `/boardingedu-prototype/`, so the local URL includes it too. That is intentional:
the app behaves the same locally as it does on Pages, and no environment variables are needed in
Phase 1.

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server. |
| `npm run build` | Typecheck, then production build to `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm test` | Vitest: pure logic + component tests. |
| `npm run test:e2e` | Placeholder for Playwright (Phase 5). |

## Test coverage so far

`npm test` currently runs 57 tests across five files:

- `src/lib/filters.test.ts` — query matching, fee-band overlap, AND/OR filter behaviour, grade
  coverage, sorting without mutation, URL round-trips, junk-parameter tolerance, filter counting.
- `src/lib/compare.test.ts` — add/remove, the three-school cap, corrupt `localStorage` recovery,
  fee formatting.
- `src/pages/SchoolsPage.test.tsx` — renders the full list from the URL, filters by checkbox and by
  search, adds a school to compare, and checks that an empty result set names only the filters that
  are on and offers to remove the one that is actually costing results.
- `src/pages/SchoolProfileCompare.test.tsx` — profile renders the right school, an unknown slug gets
  a real "not found" screen, compare renders three schools as one table with a column each (and no
  scroll container), entries can be removed, stale slugs are dropped.
- `src/App.test.tsx` — mounts the real router, layout, header, footer and the lazy home page, so a
  missing provider or a throwing route fails the suite.

The tests have already earned their keep:

- An `sr-only` span appended to a button label produced the accessible name `RemoveKaveri Valley…`
  with no space. Those buttons now take an explicit `aria-label`, and the tests assert against the
  accessible name rather than the visible text.
- The whole-app smoke test exposed that Motion's `whileInView` throws when `IntersectionObserver` is
  missing. `Reveal` now falls back to plain rendering instead of letting a decoration crash a page.

## Project structure

```
src/
  components/
    layout/      header, footer, layout shell, error boundary, wordmark
    ui/          shadcn/ui-style primitives (button, input, label, checkbox, select, dialog, badge)
    ...          SchoolCard, FilterPanel, CompareToggle, CompareBar, Motif, Reveal, states, ErrorBoundary
  data/          schools.ts — the fictional demo dataset, typed as demo data
  lib/           filters.ts, compare.ts, format.ts, useCompare, useDocumentTitle, utils
  pages/         Home, Schools, SchoolProfile, Compare, About, NotFound
  test/          setup and render helpers
  types/         domain types
.github/workflows/  ci.yml (checks on PRs), deploy.yml (Pages on push to main)
```

## Design and accessibility decisions

- Palette: navy `#142B45`, forest `#1E6653`, ivory `#F8F7F2`, gold `#C49B58`, text `#202C39`.
- **Gold is never used for text on ivory.** Measured contrast for gold on ivory is **2.39:1**, which
  fails WCAG AA. It is used only for rules, small marks, and on navy (5.6:1). Where gold-coloured text
  would be needed on a light surface, `#8A6A33` is used instead (4.67:1).
- Body text on ivory is 13.2:1; forest on ivory is 6.4:1.
- No glassmorphism, no purple gradients, no stock photography, no invented social proof.

## Deployment

Pages is already enabled for this repository with the **GitHub Actions** build type and `main` as the
source branch.

> **Known gap.** `.github/workflows/deploy.yml` currently has no `env:` block on its build step, so the
> `VITE_SUPABASE_URL` / `VITE_SUPABASE_KEY` repository variables — if they are set — are never passed to
> `npm run build`. Until they are mapped, a production build has no Supabase configuration and the app
> falls back to its static dataset, which is why the public site keeps working. Workflow files cannot be
> pushed from this sandbox (its GitHub connection is a GitHub App without the `workflows` permission),
> so this one edit has to be made in the GitHub web editor. `.github/workflows/ci.yml` is still missing
> for the same reason.

`.github/workflows/deploy.yml` runs on every push to `main` (and on manual dispatch):

1. `npm ci` → typecheck → tests → `npm run build`
2. upload `dist/` as the Pages artifact
3. deploy to https://developer3477.github.io/boardingedu-prototype/

`vite.config.ts` sets `base: '/boardingedu-prototype/'`, which must stay in sync with `BASE_PATH` in
`src/lib/constants.ts` if the repository is ever renamed.

## Roadmap

| Phase | Content | Status |
|---|---|---|
| 0 | Plan: pages, tables, permissions, risks | Done — [PLAN.md](./PLAN.md) |
| 1 | Public site with demo data, deployed | Done |
| 2 | Supabase schema, auth (PKCE), roles, RLS | In progress — SQL written and verified; auth pages next |
| 3 | Enquiry saved to the database, parent/school/admin dashboards | Not started |
| 4 | Agent dashboard and explained rule-based recommendations | Not started |
| 5 | Playwright, security review, README, 5-minute demo script | Not started |

Security posture for Phases 2–5, decided up front (see PLAN.md §4–5): RLS is the permission system,
the anon key is the only key that ever reaches the browser, public signup can only create parents, and
`role` is protected by both a column-level grant and a trigger.

## Credits

Fonts: Manrope and Inter (SIL Open Font License). Icons: Lucide (ISC). No other third-party assets,
code or copy are used.
