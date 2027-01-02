# Mobile audit — Global Boardings

Written for the mobile-first pass over the prototype. Every claim below is
either a line of source, a number from a build in this repository, or an
assertion that runs in CI on the pull request. Where something was **not**
tested, it says so.

## 0. How this was audited, and what that excludes

There is no browser in the development sandbox: `npx playwright install
chromium` cannot download, so I have not seen the site at 320px, and I have not
taken a screenshot. A visual review is therefore **outside** what this document
covers.

What replaced it:

| Method | What it can prove | What it cannot |
| --- | --- | --- |
| Source audit of every layout, sheet, overlay and tap target | Which values are written, and whether they can be right | Whether the result looks good |
| `e2e/mobile.spec.ts`, project `mobile-viewports`, in CI | Overflow, element sizes, drawer and menu behaviour, computed opacity and animation state at eight viewport sizes | Anything requiring human judgement |
| `npm run build` output in this repo | Chunk sizes, per-route splitting | Real network timing, LCP, INP |

No Lighthouse score, Core Web Vital, or "feels fast" claim appears anywhere in
this repository. There is no data behind such a claim and I did not invent one.

## 1. Sizes audited

320×568, 360×800, 375×812, 390×844, 393×873, 414×896, 430×932, 768×1024 —
the brief's list, driven from `VIEWPORTS` in `e2e/mobile.spec.ts`, over
`/`, `/schools`, `/compare` (three schools), `/schools/<slug>`, `/quiz` and
`/about`. The comparison table is deliberately loaded with three schools
because an empty table passes tests that a full one fails.

## 2. Defects found, and what was done about them

| # | Severity | Where | Root cause | Fix |
| --- | --- | --- | --- | --- |
| 1 | High | `index.html` | The viewport meta had no `viewport-fit=cover`. Without it `env(safe-area-inset-*)` resolves to **0px**, so any padding written for a notch or the home indicator is silently a no-op. | `viewport-fit=cover` added |
| 2 | High | `src/index.css` | No safe-area tokens existed, and the sticky header's height was duplicated as a literal (`top-16`, `calc(100vh-4rem)`) in three components. | `--safe-top/right/bottom/left` and `--header-h` (4rem, 4.5rem from 40rem up) added to `:root`; consumers use `var(--header-h)` |
| 3 | High | `CompareBar`, `SiteLayout` | The comparison tray is pinned to `bottom-0`, and the main region reserved a flat 6rem — on a phone with a home indicator the tray's buttons sat under the swipe bar. | Tray pads `calc(0.75rem + var(--safe-bottom))`; `<main>` reserves `calc(6rem + var(--safe-bottom))` |
| 4 | Medium | `SiteHeader` | Header content started at y=0, under a notch. Menu trigger was 36×36px — below the 44px touch target, and the icon did not change when open. | `padding-top: var(--safe-top)`; trigger `size-11` (44px), shrinking to `size-10` only at `lg:`; Menu↔X cross-morph; `aria-label` swaps Open/Close |
| 5 | Medium | `dialog.tsx`, `ComparePage`, `QuizPage`, `FilterPanel` | Four touch targets under 44px: dialog close 36px, compare-row remove 28px, quiz priority rows (label + 18px input), filter rows (18px box, ~24px row). | `size-11 sm:size-9` close, `size-10` remove, `min-h-11` rows on quiz priorities and filter options |
| 6 | Medium | `motion/HorizontalRail` | Panes used `100vh` and a hardcoded `top-16`. `100vh` on iOS includes the URL bar that is on screen when the pane opens, so the last few lines were unreachable. | `h-[calc(100dvh-var(--header-h))]` + `top-[var(--header-h)]` |
| 7 | Low | `dialog.tsx` right sheet | Slide-over content ran into the notch and home indicator. | `padding-top/bottom` include the safe-area insets |
| 8 | Low | `FilterPanel` file | A comment inside JSX and a CSS note in a ternary branch were both illegal; found by `tsc` while making changes 5 and 7. | Notes moved out of the JSX expression |

Verified rather than changed: the mobile menu already locks page scroll (the CI
spec asserts `body` overflow is not `visible` while it is open) and already
returns focus on close; the comparison table already fits three schools at
320px without a horizontal scroll, because `table-fixed` plus a narrow
attribute column keeps every column on screen.

## 3. Motion on a phone

The constraint was short, consistent, transform/opacity-only motion with no
expensive continuous animation, and nothing that survives an off switch.

- **Added**: staggered menu links (`anim-menu-item`, 35ms per index). Declared
  only under `html[data-motion='on']` **and** `prefers-reduced-motion:
  no-preference`. This matters: the global kill switch zeroes `animation-duration`
  but cannot remove `animation-delay`, so a delay-based stagger declared
  unconditionally would leave links invisible for a moment with motion off.
- **Changed**: the header icon now morphs rather than swapping, so the control
  keeps one box and one accessible name at a time.
- **Unchanged, deliberately**: hero/card/CTA entrances, gallery, quiz progress
  and dashboard motion were already in place from the earlier motion pass, and
  the audit did not find a phone-specific reason to add more. Nothing was
  animated "because it could be": the page background, the aurora field and the
  decorative motifs are static below `md`, which is where a continuous animation
  is most expensive.
- Every animated entrance ends at the element's natural layout position: no
  scale above 1, no layout-affecting property, no `height` animation.

## 4. Motion off / reduced motion — parity

Two switches exist, and both are asserted rather than assumed:

| Switch | Where it acts | Assertion |
| --- | --- | --- |
| `VITE_MOTION=off` (build-time) | `initMotion()` writes `data-motion="off"`; CSS zeroes durations and iterations | `src/lib/motion/flag.test.tsx`, `src/lib/motion/motion.test.ts` |
| `prefers-reduced-motion: reduce` (visitor) | Media query with the same rules | `mobile.spec.ts` — no animation may loop more than once, and no `h1`, `h2`, link or button on `/`, `/schools`, `/quiz`, `/compare` may sit below full opacity |

The reduced-motion run found one real false alarm during development, and the
report keeps it: the filter panel's *disabled* "Clear all filters" button is
dimmed to 55% by design, and the first version of the assertion counted it as
mid-fade. Disabled controls are now excluded from that check.

Layout parity follows from the same rule as before: content is never positioned
by an animation's end state, so turning motion off changes timing only, not
geometry. `e2e/motion.spec.ts` still passes with motion on, and the functional
projects run with motion reduced.

## 5. The enquiry workflow, against the live database

This is the part the brief was most specific about — no mocked responses hiding
failures — so it was exercised against the real Supabase project
`kejgfsfqkpxdpavfwuvv`, impersonating each role with `set role authenticated`
plus `request.jwt.claims`, and cleaned up afterwards (the enquiry count went
2 → 3 → 2).

| Step | Actor | Action | Result |
| --- | --- | --- | --- |
| 1 | Parent | `insert into enquiries` with the columns the client sends | Row created, `status = 'new'`, `assigned_agent_id = null` |
| 2 | Parent | read own enquiry | Sees it, including its status |
| 3 | Another parent | read that enquiry and its events | **0 rows** — RLS holds |
| 4 | Admin | `list_enquiries('new', …, 'Workflow Audit')` | Returned the enquiry |
| 5 | Admin | `assign_enquiry(id, agent)` | `assigned_agent_id` set, `assigned_at` stamped, an `assigned` event written |
| 6 | Agent | `set_enquiry_status(id, 'contacted', note)` | Status moved to `contacted`, a `status` event written |
| 7 | Agent | insert an internal `note` event (the client's notes path) | Inserted; `kind`, `actor_id` filled by the database |
| 8 | Parent | read status and events | Sees `contacted` and 2 events; **0** of kind `note` |
| 9 | Agent | `assign_enquiry` | Refused: *"Only school staff or an administ…"* |
| 10 | Agent (not the assignee) | `set_enquiry_status` on an unassigned enquiry | Refused: *"Enquiry not found, or you do not…"* |

Two false alarms are worth recording, because they are the reason the first two
probes looked like bugs:

- `has_table_privilege('authenticated', 'public.enquiries', 'INSERT')` is
  **false**, and that is correct. `0003_rls.sql` grants INSERT column by column
  (`parent_id, school_id, …`), and a column-level grant does not set the
  table-level privilege. The positive test above is the real proof.
- The first insert attempt was rejected with *permission denied for table
  enquiries* — because the probe supplied `id` explicitly, and `id` is
  deliberately not in the granted column list. Omitting it (the client never
  sends it) succeeds.

No front-end path swallows an error: `src/lib/enquiries.ts` throws, and
`LeadDetailPage` / `dashboards.tsx` render the message in an alert region rather
than falling back to sample data.

## 6. Performance, measured

Built in this repository, gzipped per chunk:

| Build | Chunks | Main chunk (gzip) | Notes |
| --- | --- | --- | --- |
| Static mirror (no Supabase env) | 43 | **165.1 KB** | What GitHub Pages serves |
| Configured deployment (Supabase URL + publishable key) | 43 | **220.5 KB** | Supabase client is ≈**55 KB gzip** of that |

Already in place before this pass, checked rather than re-done:

- Every route is `lazy()`-loaded in `src/App.tsx`; the largest page chunk is
  7.9 KB gzip (`HomePage`).
- Photography is WebP at 1200px with a `640w`/`1200w` `srcSet`, `sizes`,
  `loading="lazy"`, `decoding="async"`, and explicit `width`/`height` matching
  the file's 3:2 ratio, so no card moves when an image lands. The whole
  `public/images/schools` directory is 2.3 MB across 20 files.
- No render-blocking third-party font or analytics request; the site makes no
  network request at all until a visitor uses an account feature.

**Not fixed, on purpose:** the 55 KB gzip Supabase client is in the main chunk
for visitors who will never sign in. Deferring it means turning `supabase` from
a module constant into an awaited loader and rewriting the auth provider, the
enquiry client and their tests — a real change, not a tweak, and not one to
smuggle into a mobile pass. It is the single largest remaining performance win,
and it is recorded as a recommendation rather than claimed as a result.

## 7. Automated coverage added

`e2e/mobile.spec.ts` (project `mobile-viewports`, sets its own viewport per
test so it runs once):

1. No page scrolls sideways at any of the eight sizes — six pages, each
   asserting `scrollWidth - clientWidth <= 1`.
2. The comparison table fits three schools at 320px and keeps all four columns.
3. The menu opens, locks page scroll, navigates, and closes.
4. The filter drawer opens, fits the viewport, applies a filter, reports the
   count on its own button, and closes.
5. No control on `/`, `/schools`, `/quiz`, `/compare` is under 24×24px at 390px
   (checkbox and radio targets are measured by their label, which is what a
   thumb actually hits).
6. Reduced motion: no looping animation, no content left part-faded.

CI run `53294836299` on this branch: **30 passed (54.0s)** across the four
projects — `chromium`, `mobile`, `motion-on`, `mobile-viewports` — up from 24
before this pass. The unit suite stays at **209 passed / 30 files**.

## 8. What is still not true

- No human has looked at the result on a phone. Layout can be proven not to
  overflow and not to hide content; it cannot be proven to be pleasant.
- Chromium only. iOS Safari — where `100dvh`, `env(safe-area-inset-*)` and
  momentum scrolling behave differently — is untested here.
- No Lighthouse, no field data, no LCP/INP measurement.
- Horizontal galleries keep their existing peek affordance; a swipe hint or dot
  indicator would be a design decision, not a bug fix, and is not in this pass.
- The remaining backlog from the earlier review is unchanged: `shortlists` in
  the parent dashboard, directory pagination, the gallery on profiles, the last
  of the §5 motion components, the contrast pass, and the five-part verified
  data plan.
