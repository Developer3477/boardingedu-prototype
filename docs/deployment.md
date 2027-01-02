# Deployment

Two hosts, one codebase. Vercel is the canonical, indexed site. GitHub Pages stays live as a mirror
with `noindex`, because the assignment asked for Pages.

## 1. Environment variables

| Variable | Where it is used | Value |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | client | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | client | the **publishable/anon** key only |
| `VITE_SITE_ORIGIN` | build | canonical origin, e.g. `https://boardingedu-one.vercel.app` (no trailing slash) |
| `VITE_BASE_PATH` | build | `/` on Vercel, `/boardingedu-prototype/` on Pages |
| `VITE_NOINDEX` | build | `1` for the Pages mirror only |

Nothing else reaches the browser. There is no `service_role` key in this repository, in the build, or
in any variable the client can read. If a key ever leaks, rotate it in Supabase — the anon key is
public by design; the service key must never exist here.

`.env.example` holds the two client variables with empty values. `.env` is git-ignored.

## 2. Vercel (canonical)

**Current state.** The project is `boardingedu-prototype` in team `edu-ce9e`, framework Vite, Node 26.x,
`npm ci` / `npm run build` / `dist`. Production is
https://boardingedu-prototype-five.vercel.app/ — the alias that `VITE_SITE_ORIGIN`, the canonical tags
and the sitemap all name. The environment variables are `VITE_SUPABASE_URL`,
`VITE_SUPABASE_ANON_KEY`, `VITE_BASE_PATH=/` and `VITE_SITE_ORIGIN` (all targets).

Two settings are worth knowing before you look for a button:

- **Git-triggered deployments are disabled on this project** (`createDeployments: disabled`), so a push
  to `main` does not quietly publish anything. Each production deploy is created explicitly from the
  `main` commit — which is why `/about` can honestly say what it says about the last merge.
- **Deployment URLs sit behind Vercel Authentication** (`all_except_custom_domains`). The
  `…-<hash>-edu-ce9e.vercel.app` hostname will ask you to log in; the `-five` custom domain is public.
  Use the custom domain when checking anything.

**First-deploy checklist:** open `/`, `/schools`, one school page, `/quiz`, `/compare`, `/about`,
`/signin` and one deep link (paste the URL in a fresh tab). Confirm the school page's tab title names
the school.

## 3. GitHub Pages (mirror)

`.github/workflows/deploy.yml` builds on every push to `main` and publishes `dist`. It must pass:

```
VITE_BASE_PATH=/boardingedu-prototype/
VITE_NOINDEX=1
VITE_SITE_ORIGIN=<canonical origin>
```

The updated workflow is in `docs/workflows/deploy.yml` — copy it over `.github/workflows/deploy.yml`
in the repository, because the token used to write this branch is not allowed to change workflow
files.

What the mirror steps do (`scripts/postbuild-mirror.mjs`): add `robots: noindex` to **every** HTML
file in `dist` — including the prerendered route files and `404.html`.

The script no longer depends on the workflow setting `VITE_NOINDEX`. It treats any build whose
effective base path is not `/` as the mirror, because only the canonical host serves the site from the
domain root; `VITE_NOINDEX=1` forces the behaviour and `VITE_NOINDEX=0` disables it. That closed a real
gap: the workflow in the repository never passed `VITE_NOINDEX`, so the published mirror was indexed
while this document promised noindex. With the safety net, the current workflow produces the right
result, and the corrected workflow below states it explicitly anyway.

Deep links on Pages: `/boardingedu-prototype/` is a project subfolder, and GitHub Pages serves static
files only. Real files exist for every public route; for app routes Pages returns `404.html`, which is
a copy of the app shell, so the router boots and renders the right screen (with an HTTP 404 status,
which is honest: the file does not exist).

## 4. Supabase settings that must change with path routing

The app now uses `BrowserRouter`, so auth callbacks are real paths, not `#/` fragments. In the
Supabase dashboard → **Authentication → URL Configuration**:

- **Site URL:** `https://<canonical-domain>` (for local work: `http://localhost:5174`).
- **Redirect URLs** — add all of these:
  - `https://<canonical-domain>/reset-password`
  - `https://<canonical-domain>/app`
  - `https://<canonical-domain>/**` (optional convenience for preview URLs)
  - `http://localhost:5174/reset-password`
  - `http://localhost:5174/app`
  - if you deploy the Pages mirror with working auth: `https://<user>.github.io/boardingedu-prototype/reset-password`
    and `.../app`

The code produces these URLs in `authRedirectUrl()` (`src/lib/authMessages.ts`) and there is a test
asserting the shape for both a domain root and a sub-folder build.

**What the hosted project holds today** (read back from the Auth configuration, not from memory):

- **Site URL:** `https://boardingedu-prototype-five.vercel.app`
- **Redirect URLs:** `https://boardingedu-prototype-five.vercel.app/**`, `…/app`, `…/reset-password`,
  `https://boardingedu-prototype-edu-ce9e.vercel.app/**`, `https://*-edu-ce9e.vercel.app/**`,
  `https://developer3477.github.io/boardingedu-prototype/**`, `…/app`, `…/reset-password`,
  `http://localhost:5174/**`, `http://localhost:5173/**`
- Email sign-in enabled, phone off, **sign-up closed** (`disable_signup = true`, set on 2027-01-01 so
  a public preview is browse-only), email auto-confirm **on** so the demo accounts work without a
  mailbox, refresh-token rotation on, JWT lifetime 3600 s, password minimum 6 characters.

Sign-up closed gates `/auth/v1/signup` and nothing else: existing accounts sign in, password reset
still works, and the owner can still create or invite accounts from the dashboard. The app does not
hardcode the state — `src/lib/signups.ts` reads `disable_signup` from the project's public settings
endpoint and the sign-up page, the header drawer and the enquiry page react to it, so reopening
sign-ups in the dashboard needs no deploy.

If you move the site to a new domain, change **both** the Site URL and the `-five` entries in the
redirect list: a stale Site URL is what makes a reset-password email land on the wrong host.

**PKCE stays on** (`flowType: 'pkce'` in `src/lib/supabase.ts`): the code arrives in the query
string, which no router owns.

## 5. Verifying a deploy

1. `curl -s https://<domain>/schools/<slug> | grep '<title>'` → the school's name, not the site name.
2. `curl -sI https://<domain>/app/parent` → 200 (the rewrite), and the page boots to the sign-in
   prompt when signed out.
3. `curl -s https://<domain>/sitemap.xml | head` → canonical URLs on the canonical origin.
4. On the Pages mirror: `curl -s https://<user>.github.io/boardingedu-prototype/ | grep 'name="robots"'`
   → `noindex`.
5. Sign in as a demo parent, send an enquiry, and check it appears in the school and admin boards.

## 6. Local development

```bash
cp .env.example .env      # fill in the URL and anon key, or leave empty to run without Supabase
npm ci
npm run dev               # http://localhost:5174/boardingedu-prototype/
```

With no `.env`, the public site works and every account screen explains that accounts are switched
off. That is a supported state, not a broken one.

## 7. Database

Migrations are applied by hand, in order, in the Supabase SQL editor (see `supabase/README.md`):
`0001` → `0006`. Running them twice is safe where noted; the README lists the order and what each file
does. After any change, `npm run verify:migrations` proves the rules still hold.
