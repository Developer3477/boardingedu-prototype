# BoardingEdu One

A boarding-school discovery and admissions prototype, built as a Web Developer interview
assignment. **Working name only** — not an official BoardingEdu product, and not affiliated with,
endorsed by, or connected to BoardingEdu or any school mentioned here.

- **Live site:** https://developer3477.github.io/boardingedu-prototype/
- **Phase plan:** [PLAN.md](./PLAN.md)
- **Status:** Phase 2 complete. Public site plus accounts, roles and row level security, deployable to
  Vercel (canonical) and GitHub Pages (mirror).
  The SQL is in `supabase/migrations/`; it has to be run on the Supabase project by hand (see
  [Database](#database-phase-2)).

> **All school data in this repository is fictional.** Names, cities, fees, dates and facilities were
> invented so the interface can be demonstrated without copying any real school. Every listing is
> labelled as demo data where it appears. The project deliberately contains **no** reviews, ratings,
> testimonials, placement statistics or verification badges: there is no source for them, and
> inventing them would defeat the point of an admissions tool.

---

## What works today (Phases 1–2)

| Route | What it does |
|---|---|
| `/` | Editorial home page: search entry, how the flow works, board shortcuts, three sample schools, role overview. |
| `/schools` | Search and filter 11 fictional schools by board, boarding type, gender, state, annual fee band, class offered and scholarships. Sort by fee, name or year founded. |
| `/schools/:slug` | Full profile: fees, grades, boards, campus life, facilities, admissions notes, key dates, location. |
| `/compare` | Compare up to three schools in a single responsive table: a sticky header keeps the school names on screen while you read down, and three schools fit a 320px phone without sideways scrolling. |
| `/about` | What this is, what works, what does not, privacy, stack. |
| `/signin` | Email and password sign-in (PKCE flow). Shows a clear explanation instead of a dead form when the build has no Supabase configuration. |
| `/signup` | Creates a **parent** account, sends one confirmation email, and offers to resend it. |
| `/forgot-password` | Sends a reset link. The wording is identical whether or not the address has an account. |
| `/reset-password` | Chooses a new password after the emailed link; explains plainly when a link has expired. |
| `/app` | Signed-in account page: your role, your name, phone and city (really saved), sign out. Requires a session. |
| `/enquiry/:schoolSlug` | The enquiry form. Signed-in parents only — it carries a child's name, and the database refuses the insert from any other role. Shows the school's facts alongside. |
| `/app/parent` | Parent dashboard: every enquiry they sent, with its status, refreshed every 20 seconds while open. |
| `/app/parent/enquiries/:id` | One enquiry as a **visual timeline** of status changes and assignments. Internal staff notes are never sent to a parent by the database. |
| `/app/school` | School lead board by status, with the single next step on each card, agent assignment and notes on the lead page. |
| `/app/agent` | The leads a school has assigned to that agent, same board, status and notes, no reassignment. |
| `/app/admin` | Every enquiry across every school, with counts by status. |
| `/app/leads/:id` | One lead: status actions (forward only), agent picker (school/admin), internal notes, and the full timeline including notes. |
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

- **No "find my school" quiz, no shareable compare links, no motion or SEO work yet.** That is the
  "Stand out and ship" phase.
- **No agent recommendations.** The agent dashboard is real — assigned leads, status, notes — but the
  rule-based matching and explained scores are Phase 4.
- **No email template customisation.** Confirmation and reset emails use Supabase's default wording.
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

The whole schema is six SQL files in [`supabase/migrations/`](./supabase/migrations), written to be
run by hand in the Supabase SQL Editor, in order:

| File | What it creates |
|---|---|
| `0001_schema.sql` | `private` schema, the four roles (`parent`, `school`, `agent`, `admin`), seven tables |
| `0002_helpers.sql` | helper functions, safety triggers, four RPCs (`set_enquiry_status`, `assign_enquiry`, `list_active_agents`, `get_enquiry_detail`) |
| `0003_rls.sql` | grants and Row Level Security policies |
| `0004_seed_schools.sql` | the 11 fictional demo schools, generated from `src/data/schools.ts` |
| `0005_agent_lifecycle.sql` | deleting an agent account works and leaves an honest trail, a deactivated agent loses their leads, and a parent can follow their enquiry's status history but never read internal notes |
| `0006_enquiry_queries.sql` | `list_enquiries()` and `enquiry_status_counts()` — the read models every dashboard uses, filtered through the same access rule as the policies |

Step-by-step instructions, the four-role demo-account setup and the full permission table are in
[`supabase/README.md`](./supabase/README.md). Nothing in this repository contains a password or a
`service_role` key; the frontend only ever holds the project URL and the publishable key.

Two defences back every rule: the `GRANT` decides which **columns** a role may write, and RLS decides
which **rows**. `enquiries.status` has no `UPDATE` grant at all — the only route to it is an RPC that
checks access, enforces a forward-only flow, and writes an audit event. A trigger also refuses any
change to `profiles.role`, so a user cannot promote themselves even if a grant were ever too generous.

SQL cannot be executed against the hosted project from the sandbox this was built in, so the files were
verified against a real Postgres 17 compiled to WebAssembly instead:
`npm install --no-save @electric-sql/pglite && npm run verify:migrations` executes all five files in
order, re-runs them to prove they are re-runnable, and checks 68 access rules across six simulated
accounts (two parents, staff of two different schools, an agent, an admin). Last run: **68 passed, 0
failed.** That is a close imitation of Supabase, not Supabase, so the real project still has to run the
files once.

Regenerate the seed after editing the demo dataset:

```bash
npm run seed:schools
```

## Accounts (Phase 2)

Four roles, one sign-in form: parent, school staff, education agent, administrator. Public signup
creates **parents only** — not by convention, but because `profiles.role` has no column grant and a
trigger refuses the change, so a crafted request cannot promote itself.

**PKCE, because of the hash router.** GitHub Pages has no rewrite rules, so the app routes with
`HashRouter` and the router owns the URL fragment. PKCE puts its callback in the query string instead
(`…/boardingedu-prototype/?code=…`), which leaves the fragment — and the current route — intact. The
Supabase client exchanges the code for a session when it initialises, then removes it from the URL.
`flowType: 'pkce'` is set in `src/lib/supabase.ts`, not left to chance.

**What each page does**

| Page | Behaviour |
|---|---|
| `/signin` | Field validation first, then one call. Wrong password, unconfirmed email, rate limit, expired link and unreachable project each get their own sentence (`src/lib/authMessages.ts`). |
| `/signup` | Creates a parent, sends one confirmation email, and shows a "check your inbox" state with a resend button — the free plan's email limit is mentioned rather than hidden. |
| `/forgot-password` | Always answers the same way, whether or not the address has an account, so the form cannot be used to find out who is registered. |
| `/reset-password` | Waits for the link's session, then sets a new password. A used or expired link gets its own screen with a way to request another. |
| `/app` | Requires a session. Shows your role, edits your name, phone and city through a real `profiles` update, and signs out. |

**Resilience is part of the design, not an afterthought.** `src/lib/supabase.ts` exports `supabase` as
`null` when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are missing, and every account screen
renders an explanation instead of a form that cannot work. Nothing on a public page awaits Supabase:
the directory, profiles, compare and about pages render from the demo dataset immediately, whether the
project is running, paused or over quota. The session is read from local storage and never blocks paint.

**Configuration.** Copy `.env.example` to `.env` for local work. The Pages deploy maps the repository
variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` into the build. In Supabase, add your
deployed and local origins under **Authentication → URL Configuration**: the Site URL plus
`https://developer3477.github.io/boardingedu-prototype/**` and `http://localhost:5173/**` as redirect
URLs, or the confirmation and reset emails will bounce.

Only the publishable key ever reaches the browser. The `service_role` key is not used in the app, the
SQL, the scripts or CI.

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

The base path is `/boardingedu-prototype/`, so the local URL includes it too. That is intentional: the
app behaves locally exactly as it does on Pages.

No environment variables are needed to *browse* the site — that is the point of the static fallback.
To use the account pages against your own project, copy `.env.example` to `.env` and fill in the
project URL and publishable key, then restart `npm run dev`.

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server. |
| `npm run build` | Typecheck, then production build to `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm test` | Vitest: pure logic + component tests. |
| `npm run test:e2e` | Placeholder for Playwright (Phase 5). |
| `npm run seed:schools` | Regenerates `supabase/migrations/0004_seed_schools.sql` from `src/data/schools.ts`. |
| `npm run verify:migrations` | Runs the migrations and the RLS checks against Postgres in WebAssembly (needs `npm i --no-save @electric-sql/pglite`). |

## Test coverage so far

`npm test` currently runs 94 tests across eleven files:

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
- `src/lib/authMessages.test.ts` — field validation, Supabase error codes turned into sentences, and the
  redirect URL that keeps the PKCE code in front of the hash.
- `src/pages/Accounts.test.tsx` — the whole app with **no** Supabase configuration: sign-in, account and
  reset pages each explain themselves, no dead form is rendered, and the public directory still works.
- `src/pages/SignInSubmit.test.tsx` — the submit path against a stand-in client: local validation runs
  before any request, the button is disabled and `aria-busy` while in flight, and a rejected sign-in
  shows a readable alert and leaves the form usable.

- `src/types/enquiry.test.ts` — the status workflow: forward only, never reopens, never offers the
  current status, and falls back safely on an unknown value from the database.
- `src/components/enquiry/Timeline.test.tsx` — order, the from → to chips, who wrote a note, the empty
  state, and a `<time>` element on every event.
- `src/components/enquiry/LeadBoard.test.tsx` — one column per status in workflow order, each lead in
  the right column, the empty column message, the single next step per card, the saving state, and a
  link that is not nested inside a button.

The database side has its own harness, outside `npm test` because PGlite is not a declared dependency:
`node scripts/verify-migrations.mjs` runs all six migrations against Postgres 17 in WebAssembly and
checks 79 access rules across seven simulated accounts. See [`supabase/README.md`](./supabase/README.md).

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
    auth/        AuthCard, FormField, ProtectedRoute, "accounts not configured" screen
    layout/      header, footer, layout shell, error boundary, wordmark
    ui/          shadcn/ui-style primitives (button, input, label, checkbox, select, dialog, badge)
    ...          SchoolCard, FilterPanel, CompareToggle, CompareBar, Motif, Reveal, states
  data/          schools.ts — the fictional demo dataset, typed as demo data
  lib/           supabase.ts (nullable client), auth.tsx (session + role), authMessages.ts,
                 filters.ts, compare.ts, format.ts, useCompare, useDocumentTitle, utils
  pages/         Home, Schools, SchoolProfile, Compare, About, NotFound,
                 SignIn, SignUp, ForgotPassword, ResetPassword, Account
  test/          setup and render helpers
  types/         domain types
supabase/
  migrations/    0001 schema, 0002 helpers, 0003 RLS, 0004 seed, 0005 agent lifecycle
  demo-roles.sql the four demo accounts, run by the project owner
  README.md      run order, demo setup, permission table
scripts/         generate-school-seed.mjs, verify-migrations.mjs
.github/workflows/  deploy.yml (Pages on push to main). ci.yml still needs adding by hand.
```

## Design and accessibility decisions

- Palette: navy `#142B45`, forest `#1E6653`, ivory `#F8F7F2`, gold `#C49B58`, text `#202C39`.
- **Gold is never used for text on ivory.** Measured contrast for gold on ivory is **2.39:1**, which
  fails WCAG AA. It is used only for rules, small marks, and on navy (5.6:1). Where gold-coloured text
  would be needed on a light surface, `#8A6A33` is used instead (4.67:1).
- Body text on ivory is 13.2:1; forest on ivory is 6.4:1.
- No glassmorphism, no purple gradients, no stock photography, no invented social proof.

## Deployment

Two hosts, one codebase. **Vercel is canonical**; GitHub Pages stays live as a working mirror and is
marked `noindex` so the two never compete in search results.

| | Vercel (canonical) | GitHub Pages (mirror) |
|---|---|---|
| URL | project URL, root path | https://developer3477.github.io/boardingedu-prototype/ |
| Build | `npm run build` on Vercel, `base` = `/` | `deploy.yml` on push to `main`, `base` = `/boardingedu-prototype/` |
| Indexing | normal | `<meta name="robots" content="noindex">` via `VITE_NOINDEX=1` |
| Routing | `vercel.json` rewrites unknown paths to `index.html` | hash routes today; the `404.html` trick arrives with the BrowserRouter phase |

`vite.config.ts` reads `VITE_BASE_PATH` (default `/boardingedu-prototype/`, so a plain build stays
correct for Pages). The app reads the same value back through `import.meta.env.BASE_URL`, so there is
one source of truth and no second constant to forget.

**Vercel project settings** (Settings → Environment Variables):

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://kejgfsfqkpxdpavfwuvv.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | the publishable key |
| `VITE_BASE_PATH` | `/` |

`vercel.json` sets the build command, output directory, the SPA rewrite and long-lived caching for
hashed assets. It deliberately sets no `X-Frame-Options`, so the site can be embedded in a demo, and
no CSP yet — a strict policy has to allow the Supabase origin and is worth doing once, carefully.

> **Workflow files still need you.** They cannot be pushed from this sandbox (its GitHub connection is
> a GitHub App without the `workflows` permission). The README's phase report carries the full
> `deploy.yml` with the two new environment variables, and the `ci.yml` that has never existed. Both
> are ready to paste into the GitHub web editor. The misnamed `.github/workflo.github/` folder also
> still needs deleting by hand.

`vite.config.ts` also sets the dev and preview servers to bind all interfaces and accept any Host
header, because the preview is proxied.

## Roadmap

| Phase | Content | Status |
|---|---|---|
| 0 | Plan: pages, tables, permissions, risks | Done — [PLAN.md](./PLAN.md) |
| 1 | Public site with demo data, deployed | Done |
| 2 | Supabase schema, auth (PKCE), roles, RLS | Done — SQL verified against Postgres 17; migrations still to be run on the hosted project |
| 3 | Enquiry saved to the database, parent/school/admin dashboards | Done — needs your `0006` run |
| 4 | Agent dashboard and explained rule-based recommendations | Agent dashboard done; recommendations next |
| 5 | Playwright, security review, README, 5-minute demo script | Not started |

Security posture for Phases 2–5, decided up front (see PLAN.md §4–5): RLS is the permission system,
the anon key is the only key that ever reaches the browser, public signup can only create parents, and
`role` is protected by both a column-level grant and a trigger.

## Credits

Fonts: Manrope and Inter (SIL Open Font License). Icons: Lucide (ISC). No other third-party assets,
code or copy are used.
