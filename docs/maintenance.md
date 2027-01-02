# Maintenance

How to change things without breaking the properties this prototype is judged on.

## 1. The three invariants

1. **The public site never talks to Supabase.** Public pages read `src/data/schools.ts`. If you add a
   page that needs the database, it belongs behind `/app`.
2. **Permissions live in Postgres.** A UI conditional is a courtesy. If you find yourself writing
   `if (profile.role === 'admin')` to decide what data to *fetch*, stop: the query or policy is wrong.
3. **Nothing claims what the data cannot support.** No ratings, no reviews, no "verified", no
   statistics without a source. Demo schools stay labelled.

## 2. Common changes

### Add or edit a school

1. Edit `src/data/schools.ts` (the dataset the whole site reads).
2. If the school must exist in the database, add the matching seed in `scripts/generate-school-seed.mjs`
   and re-run it, then apply the seed in Supabase.
3. `npm run build` — the prerenderer writes that school's page automatically, and its title and
   description come from `metaForPath()` in `src/lib/seo.ts`.
4. `npm test`. `src/lib/seo.test.ts` asserts every public route has a unique title and description, so
   a duplicate or a missing one fails the build.

### Change the matching rules

`src/lib/match.ts` holds the weights (class 30, boarding 20, fee 25, board 15, gender 10, priority 8)
and the bands (strong ≥ 85, possible ≥ 60, stretch). Two rules:

- Every factor must describe a fact from the dataset, and every point must be visible in the UI.
- A score is the sum of the factors it lists. Never add a hidden term.

`src/lib/match.test.ts` covers the arithmetic; extend it with the case that motivated the change.

### Add a route

1. Add the page under `src/pages/`, and the route in `src/App.tsx` (`lazy()` for chunks).
2. Public route? Add it to `PUBLIC_ROUTES` in `src/prerender/entry.tsx` **and** to the eager imports
   in `src/prerender/pages.ts`, then add a case in `metaForPath()`/`headTags()`.
3. Session-dependent route? Make sure `metaForPath()` sets the right `noindex` value and that
   `vercel.json` has a rewrite for it (or that a prerendered file exists). `npm test` fails on a
   route with neither — `src/lib/deployRoutes.test.ts` walks `App.tsx` and checks `vercel.json`,
   because the dev server answers every path and production does not.
4. `npm run build`, then check `dist/<route>/index.html` has the right title.

### Change the database

1. New file in `supabase/migrations/`, numbered in order. Never edit an applied migration.
2. Add assertions to `scripts/verify-migrations.mjs` in the same commit — the verifier is the only
   thing proving a policy still does what it says.
3. Update `supabase/README.md` and the ER diagram in `docs/design.md` if the shape changed.

### Move hosts or add a domain

Change `VITE_SITE_ORIGIN` (build), then re-deploy both hosts, then update the Supabase redirect URLs
listed in `docs/deployment.md` §4, then re-check `dist/sitemap.xml`.

## 3. Where things live

| Concern | File |
| --- | --- |
| Design tokens, palette, type scale | `src/index.css`, `src/components/ui/*` |
| Site-wide copy and notices | `src/lib/constants.ts`, `src/components/layout/SiteFooter.tsx` |
| Titles, descriptions, canonicals, JSON-LD | `src/lib/seo.ts` |
| Prerenderer | `scripts/prerender.mjs`, `src/prerender/*` |
| Mirror noindex | `scripts/postbuild-mirror.mjs` |
| SQL rules | `supabase/migrations/*`, `scripts/verify-migrations.mjs` |
| Motion | `src/components/motion/*`, `src/components/Reveal.tsx`, `src/lib/viewTransition.ts` |

## 4. Known limitations to keep in mind

- **Pages deep links return HTTP 404** for app routes. The page works; the status code is a static
  hosting limitation. Vercel rewrites avoid it.
- **`robots.txt` is ignored on a `github.io` project subfolder** — search engines only read it at a
  domain root. That is why the mirror is noindexed in the HTML instead of relying on `robots.txt`.
- **No `og:image`.** There is no designed social image yet; adding one means generating a real file,
  not pointing at the favicon.
- **Structured data is deliberately minimal** (one `WebSite` record). Do not add
  `EducationalOrganization` markup for fictional schools.
- **Playwright only runs in CI.** The build sandbox cannot download browsers, so a green e2e
  claim must come from a GitHub Actions run, not from a local one.
- **The demo dataset is code.** Changing a fee in `schools.ts` changes the site; the database seed has
  to be regenerated separately.

## 5. Before every push

```bash
npm run typecheck && npm test && npm run verify:migrations && npm run build
```

Then look at the routes you touched in `npm run dev`. If a phase or feature is unfinished, say so in
the README rather than in a comment nobody reads.
