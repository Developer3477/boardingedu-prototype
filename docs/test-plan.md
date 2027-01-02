# Test plan and results

Two rules govern this document: it lists **what was actually run**, and it says plainly what was
**not** run and why. A green number below means the command ran and passed in the author's sandbox on
the date of the last commit.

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

| Check | Command | Result |
| --- | --- | --- |
| TypeScript, strict | `npx tsc --noEmit` | Clean, no output |
| Unit + component tests | `npx vitest run` | **159 passed / 18 files**, 0 failed |
| SQL access rules | `npm run verify:migrations` | **79 passed, 0 failed** — "Every access rule held." |
| Production build | `npm run build` | Built in ~75 ms; prerender wrote 16 pages + `404.html` + `sitemap.xml` + `robots.txt` |
| Static deep links | Pages-style static server over `dist/` | `/`, `/schools/`, `/schools/<slug>/`, `/quiz`, `/compare`, `/about` → 200 with their own `<title>`; `/app/parent` and `/signin` → the app shell, which boots the router |
| Prerender output | `grep` on `dist/**/index.html` | Unique title, description and canonical per page; noindex on the private shell |

## 3. What the 159 tests cover

| Area | File(s) | Count |
| --- | --- | --- |
| Filtering, sorting, URL round-trip, "remove the filter that costs results" | `lib/filters.test.ts`, `pages/SchoolsPage.test.tsx` | 18 |
| Compare list, storage, share links, shared-link seeding, layout of three schools | `lib/compare.test.ts`, `pages/SchoolProfileCompare.test.tsx` | 26 |
| Rule-based matching (weights, bands, misses) and quiz URL round-trip | `lib/match.test.ts`, `lib/matchUrl.test.ts` | 23 |
| Quiz page behaviour (empty state, scoring, junk links, priorities) | `pages/QuizPage.test.tsx` | 6 |
| Enquiry types, status workflow helpers, timeline and lead board | `types/enquiry.test.ts`, `components/enquiry/*.test.tsx` | 15 |
| Auth messaging, redirect URLs, sign-in form states | `lib/authMessages.test.ts`, `pages/SignInSubmit.test.tsx`, `pages/Accounts.test.tsx` | 18 |
| SEO: per-route titles, canonicals, noindex, escaping, no rating claims | `lib/seo.test.ts` | 12 |
| Motion: opening sequence (duration, skip, once per session, reduced motion), view transitions | `components/motion/OpeningSequence.test.tsx`, `lib/viewTransition.test.ts` | 13 |
| Copy-link behaviour and clipboard fallback | `components/CopyLinkButton.test.tsx` | 3 |
| App shell, layout, not-found | `App.test.tsx`, others | 7 |
| Formatting helpers | `lib/format`, `pages/HomePage` | remaining |

The SQL verifier is separate from Vitest: it spins up `pglite`, applies `0001`–`0006` in order, seeds
two parents, two schools, an agent and an admin, and then asserts 79 rules — including that an
anonymous visitor cannot call the dashboard queries, that a parent cannot read staff notes, and that a
deactivated agent's `list_enquiries()` returns nothing.

## 4. What was **not** run, and why

| Not run | Reason | What it means for you |
| --- | --- | --- |
| Playwright specs (`e2e/public.spec.ts`) | The sandbox could not download browsers (the Playwright CDN is not reachable from it) | The specs are written and configured. Run `npx playwright install && npm run test:e2e` locally or let CI run them |
| Live Supabase flows (sign-in, send enquiry, dashboard reads) | No network path from the sandbox to the Supabase project | The rules are verified in `pglite`; the *hosted* path needs your demo accounts. `docs/README` lists the steps |
| Vercel deployment and its rewrites | No access to Vercel from the sandbox | `vercel.json` handles app routes explicitly; check the first deploy against `docs/deployment.md` §5 |
| Lighthouse / axe audits | No browser | Colour contrast and focus states were checked by hand; treat an automated audit as pending |

Nothing above is described as passing anywhere in this repository.

## 5. Manual checks performed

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

## 6. Security checks

| Check | Where |
| --- | --- |
| No `service_role` key in the repository or the browser bundle | `grep -r service_role` returns only documentation warnings |
| Only `VITE_SUPABASE_URL` and the anon key are read by the client | `src/lib/supabase.ts` |
| Nobody can change their own role | 0002 trigger, asserted in the verifier |
| A parent cannot read staff notes | 0004 policy + verifier |
| A deactivated agent sees nothing | 0005 policy + verifier |
| Anonymous users cannot call the read models | 0006 `revoke` + verifier |
| Demo pages cannot be indexed as real schools | Every page labelled; `robots.txt` disallows app routes; pages mirror is `noindex` |

## 7. Definition of done used for each phase

A phase is finished when: `tsc` is clean, `vitest` is green, `verify:migrations` is green (if SQL
changed), `npm run build` succeeds, the changed routes were opened and used by hand, and the README
describes the state honestly. Anything not done was reported as not done.
