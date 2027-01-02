# Test plan and results

Two rules govern this document: it lists **what was actually run**, and it says plainly what was
**not** run and why. A green number below means the run happened and passed — in the author's sandbox,
in CI, or against the hosted project, whichever the table says; it is never carried over from an
earlier commit without saying so.

## 1. How to run everything

```bash
npm ci
npm run typecheck          # tsc --noEmit, strict
npm test                   # Vitest: unit + component tests
npm run verify:migrations  # SQL access rules, in an in-process Postgres (pglite)
npm run build              # client build + SSR bundle + prerender + mirror script
npm run test:e2e           # Playwright (needs browsers: npx playwright install)
```

## 2. Results — last full run

Re-run from a clean `npm ci` (no `node_modules`, no `dist`) in January 2027, immediately before the
commit that carries this file. Nothing in this table is carried over from an earlier run.

| Check | Command | Result |
| --- | --- | --- |
| TypeScript, strict | `npm run typecheck` | Clean, exit 0, no output |
| Unit + component tests | `npx vitest run` | **330 passed / 41 files**, 0 failed |
| Lint | `npm run lint` (local; CI job `ESLint` pending a paste — see `docs/workflows/ci.yml`) | **0 errors, 0 warnings** across `src`, `e2e`, `scripts` |
| SQL access rules | `npm run verify:migrations` | **95 passed, 0 failed** — "Every access rule held." (seven files, `0001`–`0007`) |
| Production build | `npm run build` | Client + SSR bundle built; prerender wrote 16 pages + `404.html` + `sitemap.xml` + `robots.txt` |
| Static deep links | Vercel-style static server over `dist/` | `/`, `/schools`, `/schools/<slug>`, `/compare`, `/about` → 200 with their own `<title>`; `/signin`, `/app/parent` → the app shell; unknown path → `404.html` with status 404 |
| Prerender output | `grep` on `dist/**/index.html` | Unique title, description and canonical per page; `sitemap.xml` carries the canonical origin; noindex on the mirror |
| Live deployment | `fetch` of the production URLs | `https://boardingedu-prototype-five.vercel.app/` and `/schools/kaveri-valley-international-school` return their prerendered titles; `/signin` returns the shell; `sitemap.xml` lists 16 URLs on that origin |
| Hosted database, schema | SQL against `kejgfsfqkpxdpavfwuvv` | 11 seeded schools, **25 policies** (3 of them on `institute_applications`), 10 triggers (`pg_trigger`, non-internal, `public` + `auth`), 20 functions in `public`/`private`; four demo accounts with roles; auth and db reported healthy |
| Hosted database, `0007` | Catalogue queries against `kejgfsfqkpxdpavfwuvv` after applying it | Table exists, RLS on, 3 policies (`insert_self` INSERT, `select_own` SELECT, `update_admin` UPDATE), `authenticated` holds table `SELECT` plus column grants (`INSERT` 12 columns, `UPDATE` 5), `anon` holds nothing, no `DELETE` grant, **0 rows** |
| Hosted database, row-level security | SQL impersonating each role on `kejgfsfqkpxdpavfwuvv` | **14 checks, all as intended** — see §6 |
| Playwright smoke tests | CI run `53328250424` on `arena/b3b4bd52-boardingedu-prototype`, job "Playwright smoke tests" | **67 passed (1.6m)** across four projects — `chromium`, `mobile`, `motion-on`, `mobile-viewports`; the mobile viewport spec is described in `docs/mobile-audit.md` §7. The three institute-registration checks and the four matching-page checks run in `chromium` and `mobile`; the matching-page specs assert `naturalWidth > 0`, so a photograph that 404s fails CI rather than shipping. The contrast audit walks six routes — home, schools, a profile, about, the matching page with answers, and institute registration — in both themes at 390px and 1280px |
| Mobile viewport sweep | Same CI run, project `mobile-viewports` | Eight viewport sizes (320×568 … 768×1024) over six pages: no horizontal overflow; the 3-school comparison table fits 320px; menu locks scroll; filter drawer fits and applies; no control under 24px; no looping animation and no half-faded content under reduced motion |
| Enquiry workflow, live database | SQL impersonating parent, second parent, school staff, agent and admin on `kejgfsfqkpxdpavfwuvv` | **10 steps, all as intended** — parent insert → admin assign → agent status + note → parent sees status and not the private note; assignment and cross-agent status changes refused. Test rows deleted afterwards (count 2 → 3 → 2). See `docs/mobile-audit.md` §5 |

`@electric-sql/pglite` is now a declared devDependency. It used to be an on-demand install, which meant
`npm ci && npm run verify:migrations` failed in CI with `ERR_MODULE_NOT_FOUND` — the workflow ran a
step that could not work on a clean checkout. That is fixed, and the step was re-run here to prove it.

## 3. What the 330 tests cover

| Area | File(s) | Count |
| --- | --- | --- |
| Filtering, sorting, URL round-trip, "remove the filter that costs results" | `lib/filters.test.ts`, `pages/SchoolsPage.test.tsx` | 18 |
| Compare list, storage, share links, shared-link seeding, layout of three schools | `lib/compare.test.ts`, `pages/SchoolProfileCompare.test.tsx` | 26 |
| Rule-based matching (weights, bands, misses, the state and class-size answers) and quiz URL round-trip | `lib/match.test.ts`, `lib/matchUrl.test.ts` | 29 |
| Quiz page behaviour (empty state, scoring, junk links, priorities, the new answers, the band summary, the strong-only filter, compare-the-top-three, the answer chips, the jump links) | `pages/QuizPage.test.tsx` | 13 |
| School photographs: the generated files exist at both sizes and really are 3:2, no orphans, URLs respect the deploy base; the plate falls back to the drawn motif when a file 404s or a listing has none | `lib/media.test.ts`, `components/SchoolPlate.test.tsx` | 9 |
| Enquiry types, status workflow helpers, timeline and lead board | `types/enquiry.test.ts`, `components/enquiry/*.test.tsx` | 15 |
| Auth messaging, redirect URLs, sign-in form states | `lib/authMessages.test.ts`, `pages/SignInSubmit.test.tsx`, `pages/Accounts.test.tsx` | 18 |
| SEO: per-route titles, canonicals, noindex, escaping, no rating claims | `lib/seo.test.ts` | 12 |
| Motion: opening sequence (duration, skip, once per session, reduced motion), view transitions, split heading (text, accessible name, reduced motion) | `components/motion/OpeningSequence.test.tsx`, `components/motion/SplitHeading.test.tsx`, `lib/viewTransition.test.ts` | 16 |
| Copy-link behaviour and clipboard fallback | `components/CopyLinkButton.test.tsx` | 3 |
| Institute registration: field rules (website scheme, phone shape, message limit, the claim branch), the insert and its `submitted_by`, the refusal path, the signed-out page, the admin decision | `lib/instituteApplications.test.ts`, `pages/InstituteRegister.test.tsx`, `pages/InstituteRegisterSignedOut.test.tsx`, `pages/InstituteRequests.test.tsx` | 22 |
| App shell, layout, not-found | `App.test.tsx`, others | 7 |
| Deployed origin can serve every route: each route in `App.tsx` is prerendered or rewritten to `app.html`, no rewrite shadows a prerendered page, the prerender list has not drifted | `lib/deployRoutes.test.ts` | 25 |
| Formatting helpers | `lib/format`, `pages/HomePage` | remaining |

The SQL verifier is separate from Vitest: it spins up `pglite`, applies `0001`–`0007` in order, seeds
two parents, two schools, an agent and an admin, and then asserts 95 rules — including that an
anonymous visitor cannot call the dashboard queries, that a parent cannot read staff notes, that a
deactivated agent's `list_enquiries()` returns nothing, and that a school office cannot approve its own
registration request, edit the facts after filing, or delete it.

## 4. What was **not** run, and why

| Not run | Reason | What it means for you |
| --- | --- | --- |
| Playwright **locally** | The sandbox still cannot download browsers (`npx playwright install chromium` fails) | It runs in CI on every pull request and push to `main`; that is where the green result comes from |
| Sign-in and dashboard clicks in a browser | No browser in the sandbox | The database the UI calls is verified against the hosted project, role by role (§6), and the redirect URLs are set. What is missing is a human typing the demo password into `/signin` and clicking through `/app/*` |
| Vercel rewrites for signed-in routes | Only HTTP GETs were checked | `/signin` and `/app/parent` return the app shell on the live domain; a real session has not been driven through it |
| Lighthouse / axe audits | No browser | Colour contrast and focus states were checked by hand; treat an automated audit as pending |

## 5. What the first real Playwright run caught

The suite existed for two phases before it executed. The first CI run
(`53268459933`) failed with four distinct faults, read from the check-run
annotations because the job log and the HTML report were unreachable from the
build sandbox:

| Fault | Symptom | Fix |
| --- | --- | --- |
| Phone layout, not just phone width | The filter spec checked a filter checkbox on a 412px viewport, where filters live behind a Radix dialog (`hidden lg:block` vs `lg:hidden`) | Open the Filters button first (`filterCheckbox` helper) |
| Radix checkbox and `locator.check()` | `Clicking the checkbox did not change its state` — the URL and results did change; Playwright's poll was reading a replaced DOM node | Assert the address bar (the behaviour under test) and keep a jsdom assertion that the tick follows the URL |
| Copy-pasted heading text | Not-found screen says "That page does not exist"; the spec looked for "not found" | Widen the pattern |
| The suite runs without a backend | The enquiry screen honestly says accounts are off; the spec demanded an enquiry heading | Accept either state; reject a blank page |

Two smaller ones went with them: `evaluateAll` does not auto-wait, so the compare
spec collected zero slugs from a client-rendered list; and the "fresh profile"
used a second page in the same context, which shares `localStorage`, so it was
never actually empty.

Nothing above is described as passing anywhere in this repository.

## 6. What the hosted database actually enforced

The rule set was already verified in `pglite` (79 rules). This is the other half: the same policies
running on the hosted project, `kejgfsfqkpxdpavfwuvv`, after `0001`–`0006` were applied — `0007` was
added later and checked by catalogue queries (§2), not by impersonation.

**Method.** Each statement ran in one transaction that first set
`request.jwt.claims = {"sub": "<that user>", "role": "authenticated"}` and then
`set role authenticated` — which is what PostgREST presents to the database for a signed-in request.
The role, the grants and the policies are therefore the real ones. This is **not** the same as driving
the browser: it exercises the database the UI calls, not the UI.

| Actor | Attempt | Result on the hosted project |
| --- | --- | --- |
| Parent | Insert an enquiry for their own id | Accepted, returned `status = new` |
| Parent | Insert an enquiry with somebody else's `parent_id` | Rejected: `42501 new row violates row-level security policy` |
| Parent | `update enquiries set status = 'offer'` | Rejected: `42501 permission denied for table enquiries` — there is no `UPDATE` grant at all |
| Parent | Read `enquiries`, `profiles`, `enquiry_events` | 2 enquiries (own), 1 profile (own), **0** events |
| Parent | Call `list_active_agents()` | Rejected: `42501 Only school staff or an administrator can…` |
| School staff | Read `enquiries` | **1** — the row for `kaveri-valley-international-school`; the other school's row is invisible |
| School staff | `assign_enquiry()` on the other school's row | Rejected: `42501 Enquiry not found, or you do not have access to it.` |
| School staff | `assign_enquiry()` on their own row | Accepted; wrote an `assigned` event naming the agent |
| School staff | Insert an event claiming `kind = 'status'`, `to_status = 'offer'`, `actor_role = 'admin'` | Rejected: `42501 permission denied for table enquiry_events` — only `(enquiry_id, note)` are granted |
| School staff | Insert a plain note | Accepted; the trigger stamped `kind = note`, `actor_role = school`, status columns `null` |
| School staff | `set_enquiry_status('contacted')` | Accepted; status became `contacted`, 3 events in the thread |
| Parent | Re-read the same enquiry | Timeline shows `assigned, status` only — the internal note is **absent**, the status is visible |
| Agent (assigned, active) | Read | 1 enquiry, events `assigned, note, status` |
| Agent (while `agent_profiles.active = false`) | Read | **0** enquiries, 0 events; set back to `active = true` afterwards |
| Admin | Read | 2 enquiries, 4 profiles, 11 schools |
| Anonymous | Read `enquiries` | `42501 permission denied`; `has_table_privilege('anon', …) = false` |
| Anonymous | Read `schools` | 11 — the public read model the mirror uses |

The grants themselves are worth recording, because they explain several of the refusals above:
`authenticated` holds table-level `SELECT` on `enquiries`, `enquiry_events` and `profiles`, and every
`INSERT` is granted column by column — `enquiries`: `school_id`, `parent_id`, `student_name`,
`student_grade`, `message`, `contact_email`, `contact_phone`; `enquiry_events`: `enquiry_id`, `note`;
`profiles`: `UPDATE` on `full_name`, `phone`, `city`. A client cannot name a column it was not granted,
so the forged-status attempt fails before any trigger sees it.

**Two demo enquiries now exist in that database**, created by the parent in the run above and left in
place so the school, agent and admin boards are not empty:
`a1ea472a-4bdb-4264-b225-d5c77df4477c` (contacted, assigned to Demo Agent, one internal note) and
`8ae17517-918f-4234-add6-61b910d37b2c` (new, unassigned). They are demo data, like the schools.

## 7. Manual checks performed

1. **Public site with no Supabase configuration** — `vitest` covers it (`Accounts.test.tsx`), and the
   production build starts with no environment variables at all.
2. **Deep links on a Pages-like host** — a small static server with the real directory rules served
   `dist/`: directory index files win over the shell, and unknown paths fall through to `404.html`.
   This is exactly how GitHub Pages behaves, and it is why the mirror works.
3. **Prerendered HTML is real content** — the school pages in `dist/` contain the school's name,
   fees, boards and admissions note as text, not as a JavaScript call.
4. **Dev server renders every new module** — each route was requested from `vite dev` and returned
   HTTP 200 with no transform errors.
5. **Reduced motion** — the opening sequence does not mount at all when
   `prefers-reduced-motion: reduce` is set (asserted in tests); the journey story renders as a plain
   list.

## 8. Security checks

| Check | Where |
| --- | --- |
| No `service_role` key in the repository or the browser bundle | `grep -r service_role` returns only documentation warnings |
| Only `VITE_SUPABASE_URL` and the anon key are read by the client | `src/lib/supabase.ts` |
| Nobody can change their own role | 0002 trigger, asserted in the verifier |
| A parent cannot read staff notes | 0004 policy + verifier; also checked against the hosted project (§6) |
| A deactivated agent sees nothing | 0005 policy + verifier; also checked against the hosted project (§6) |
| Anonymous users cannot call the read models | 0006 `revoke` + verifier, and no `SELECT` grant on `enquiries` at all on the hosted project (§6) |
| A registration request cannot be filed in somebody else's name, approved by its submitter, edited after filing, or deleted | 0007 policies + column grants; verified in the verifier and checked on the hosted project (§2) |
| Demo pages cannot be indexed as real schools | Every page labelled; `robots.txt` disallows app routes; pages mirror is `noindex` |

## 9. Definition of done used for each phase

A phase is finished when: `tsc` is clean, `vitest` is green, `verify:migrations` is green (if SQL
changed), `npm run build` succeeds, the changed routes were opened and used by hand, and the README
describes the state honestly. Anything not done was reported as not done.

## Both motion modes

Playwright runs three projects, not two:

| Project | Viewport | Motion | Files |
|---|---|---|---|
| `chromium` | Desktop Chrome | `reducedMotion: 'reduce'` | all specs except `motion.spec.ts`, `mobile.spec.ts` |
| `mobile` | Pixel 7 | `reducedMotion: 'reduce'` | all specs except `motion.spec.ts`, `mobile.spec.ts` |
| `motion-on` | Desktop Chrome | `no-preference` | `e2e/motion.spec.ts` only |
| `mobile-viewports` | Desktop Chrome, viewport set per test | `reducedMotion: 'reduce'` | `e2e/mobile.spec.ts` only — eight phone sizes, so it runs once rather than once per device |

The functional suite keeps reduced motion forced, which is what it was written for. `motion-on`
re-walks the same journeys with the opening panel, page transitions, staggered reveals and FLIP moves
live, and asserts three things that decoration must never break: content is visible while animations
run, every interaction still completes, and no page scrolls sideways. If an animation ever blocks a
click or leaves a region at opacity 0, `motion-on` fails while the reduced-motion projects still pass —
which is exactly the bug that would otherwise ship.
