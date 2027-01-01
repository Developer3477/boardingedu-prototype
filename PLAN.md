# BoardingEdu One — Phase 0 Plan

**Status:** Phase 0 deliverable. No application code written. Working name: *BoardingEdu One* (my proposal, not official).
**Interview rehearsal project** — not affiliated with, and not endorsed by, BoardingEdu or any school.

---

## 1. What I checked before planning

| Check | Result |
|---|---|
| Repo state | Empty apart from a one-line `README.md`. Single commit `bc649be` on `main`. |
| Repo visibility | Public. Good: free GitHub Actions minutes and Pages. |
| GitHub Pages | Already enabled, `https://developer3477.github.io/boardingedu-prototype/`, **build type: GitHub Actions, source branch `main`**. |
| Base path | `/boardingedu-prototype/` matches the Pages project path, so `base` and the live URL agree. No custom domain needed. |
| Local toolchain (sandbox) | Node 22, npm 10, git, gh — all available. |

Two consequences you should know now:

1. **Pages deploys from `main`.** Your instructions say I only work on this branch, so deployment happens when you merge my PR. That is the cleanest audit trail anyway, but it means "phase finished" = "you merged the PR".
2. **Colour contrast measured, not assumed.**

| Pair | Ratio | Verdict |
|---|---|---|
| Body `#202C39` on ivory `#F8F7F2` | 13.2:1 | Excellent |
| Navy `#142B45` on ivory | 13.4:1 | Excellent |
| Forest `#1E6653` on ivory | 6.4:1 | Good (text + buttons) |
| **Gold `#C49B58` on ivory** | **2.4:1** | **Fails WCAG AA. Never for text.** |
| Gold `#C49B58` on navy `#142B45` | 5.6:1 | Fine |
| Darkened gold `#8A6A33` on ivory | 4.7:1 | Passes AA — use this if gold text on light is ever needed |

So gold stays as you asked — *sparingly* — but strictly as: rules/dividers, icons on navy or forest, focus tints, small marks. Never gold body text or gold links on ivory.

---

## 2. The honest scope call (please read this one)

Your phase list is a 4-role product with auth, RLS, four dashboards, recommendations, unit tests, e2e tests, a security review, a README and a demo script — in 2–3 days, alone, for free. Engineering-wise the spine is roughly:

| Phase | Realistic effort | Note |
|---|---|---|
| 1 Public site | ~0.75–1 day | The most demo-visible work. Do not rush it. |
| 2 Auth + schema + RLS | ~0.5 day | Plus *your* time to create the project and run SQL. |
| 3 Enquiry + 3 dashboards | ~0.75–1 day | Biggest surface area: parent, school, admin. |
| 4 Agent + recommendations | ~0.5 day | The first thing to shrink. |
| 5 Tests, security review, docs | ~0.5 day | Non-negotiable for a security-focused role. |

That is ~3–3.5 days of focused work **before** review rounds, bug fixes and deployment debugging. It does not fit comfortably. My recommendation:

- **Protect the spine:** Phase 1 → 2 → 3 → 5 (tests + security review + README + demo script). A gorgeous public site with a genuinely tight RLS story and one working end-to-end flow beats four half-built dashboards. Interviewers test the claim they can poke at.
- **Phase 4 is negotiable.** Agent dashboard can be a read-only referral list plus a client-side, rule-based match score with a visible explanation — no new tables beyond one nullable `agent_id` column. If time is short, cut the agent dashboard entirely and keep recommendations (they are pure functions and cheap to unit test).
- **Cut order if the clock bites:** agent dashboard → school "visits" scheduling → admin write actions → compare table beyond 3 schools. Never cut: RLS, the enquiry flow, tests, the security review.

I would rather show you four finished things than five unfinished ones. Tell me if you disagree.

---

## 3. Pages and routes

HashRouter, so every URL is `https://…/boardingedu-prototype/#/schools/…`. Deep links survive a refresh on Pages because the server only ever serves `index.html`.

### Public (Phase 1 — no backend at all)

| Route | Page | Notes |
|---|---|---|
| `/` | Home | Editorial hero, "how admissions work here" 3-step explainer, 3 sample schools, role entry points (hidden until those phases exist). |
| `/schools` | Search + filters | Filters in the URL query (`#/schools?board=CBSE&fees=under-6`), so results are shareable and the back button works. Filters: free-text, board, boarding type, gender, state/city, annual fee band, grades offered, scholarship. Sort by fee/name. |
| `/schools/:slug` | School profile | Overview, at-a-glance facts grid, academics & boards, boarding & campus life, annual fee bands, admissions process + key dates, location, "Add to compare", enquiry CTA. Persistent demo-data label. |
| `/compare` | Compare | Up to 3 schools. Real `<table>` at `lg+`; stacked comparison cards on mobile (a horizontally scrolling table is unusable on a phone). Stored in `localStorage` for Phase 1. |
| `/about` | About this prototype | What it is, why the flows are shaped this way, explicit demo-data and non-affiliation statement. |
| `*` | Not found | Friendly 404 with search link. |

Phase 1 also ships the app shell: header with mobile menu, footer, skip link, `Demo data` banner, error boundary, empty and loading states, and a 404 route.

### Auth and app (Phases 2–4)

| Route | Page | Phase |
|---|---|---|
| `/signin`, `/signup`, `/forgot-password`, `/reset-password` | Auth | 2 |
| `/app` | Redirects to the dashboard for your role | 2 |
| `/app/parent` | My enquiries, shortlist | 3 |
| `/app/parent/enquiries/:id` | Enquiry detail + status history | 3 |
| `/app/school` | Enquiry inbox for my school, status changes | 3 |
| `/app/agent` | Referrals, recommendation tool | 4 |
| `/app/admin` | All schools (read), all enquiries (read), demo users list (read) | 3 |
| `/enquiry/:schoolSlug` | Enquiry form (also reachable from the profile page) | 3 |

Rule I will hold to: **any element that does not yet work is not rendered.** No `href="#"`, no dead buttons, no "coming soon" shells. Nav items appear as their phase ships.

---

## 4. Database design

Postgres on Supabase. Enum `app_role`: `parent | school | agent | admin`. Enum `enquiry_status`: `new | contacted | visit_scheduled | admitted | closed`.

| Table | Key columns | Purpose |
|---|---|---|
| `profiles` | `id` (= `auth.users.id`), `full_name`, `role` (default `parent`), `phone`, `city`, `created_at` | One row per user. Created by trigger on signup. |
| `schools` | `id`, `slug` (unique), `name`, `city`, `state`, `boarding_type`, `gender`, `boards text[]`, `grades_from`, `grades_to`, `annual_fee_min`, `annual_fee_max`, `founded_year`, `student_teacher_ratio`, `scholarships`, `summary`, `highlights jsonb`, `is_demo`, `published` | The 8–12 fictional schools. Also seeded so search can later move server-side. |
| `school_staff` | `school_id`, `user_id`, `title` | Maps a partner account to **its** school. Drives partner RLS. |
| `enquiries` | `id`, `school_id`, `parent_id`, `student_name`, `student_grade`, `message`, `contact_email`, `contact_phone`, `status` (default `new`), `agent_id` (nullable), `created_at`, `updated_at` | The one real write path. |
| `enquiry_events` | `id`, `enquiry_id`, `actor_id`, `from_status`, `to_status`, `note`, `created_at` | Audit trail. Makes the security review and the parent's status timeline real, not cosmetic. |
| `shortlists` | `parent_id`, `school_id`, `created_at` | Saved/compared schools for signed-in parents. |

Agent referral codes live as a nullable `agent_id` on `enquiries` — no extra table until the feature earns one. `auth.users` is never queried directly.

### Permissions (all enforced in RLS, not just in the UI)

Default deny. Every table has RLS **enabled** plus explicit policies; no table is readable just because it exists.

| Table | anon | parent | school partner | agent | admin |
|---|---|---|---|---|---|
| `schools` | read (published) | read | read | read | read + write |
| `profiles` | — | read/update **own**, excluding `role` | read own | read own | read all |
| `school_staff` | — | — | read own rows | — | read all |
| `enquiries` | **insert only** (public form, `parent_id` nullable) | insert own, read own, update own while `status = 'new'` | read only rows for their school; update `status` + append event | read rows where `agent_id = auth.uid()` | read all, write all |
| `enquiry_events` | — | read for own enquiries | read + insert for their school | read for their referrals | read all |
| `shortlists` | — | own rows only | — | — | read all |

Specific hardening I plan, because "role" fields are the classic escalation hole:

- Signup trigger hardcodes `role = 'parent'`. The email signup form never accepts a role field.
- `role` is protected **twice**: column-level grant (`grant update (full_name, phone, city)` for `authenticated`, so `role` is not even updatable at the privilege layer) **and** a `before update` trigger that rejects any role change made outside an admin context.
- Helper functions (`is_admin()`, `has_school_access(school_id)`) live in a non-exposed `private` schema and are `security definer` with `set search_path = ''`. This is deliberate: a policy on `profiles` that selects from `profiles` recurses and breaks. Every reviewer who has done this before will look for exactly this.
- Partner-facing parent contact details are exposed through one RPC that returns only the columns a partner legitimately needs for their own enquiries — never a raw `profiles` join.
- `updated_at` maintained by trigger, not by clients.
- Column-level `insert` grants on `enquiries` so a parent cannot forge `status`, `agent_id` or `created_at`.

Anyone with the anon key can call your API. So the plan treats RLS as *the* permission system and the UI as convenience only.

---

## 5. Auth approach (and why PKCE is right here)

- Supabase Auth with `flowType: 'pkce'`. With HashRouter, everything after `#` belongs to the router, so implicit-flow tokens arriving in the fragment would collide with route parsing. PKCE returns `?code=…` in the query string, which the router ignores — you called this correctly.
- `detectSessionInUrl: true`, `persistSession: true`, `autoRefreshToken: true`.
- `emailRedirectTo` must be the exact deployed URL (`https://developer3477.github.io/boardingedu-prototype/`). It must also be on the Supabase redirect allowlist, together with `http://localhost:5173/boardingedu-prototype/`. A mismatch here is the single most common "login silently does nothing" bug, so it goes in the README as a setup step.
- Only the project URL and the **publishable/anon** key go in the frontend, via `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Both are public by design; gitignored locally, supplied as GitHub Actions repo *variables* at build time. `.env.example` documents the names with placeholder values. I will never ask for the `service_role` key, and no password goes into the repo.
- The app must work signed-out and unconfigured: if the env vars are missing, auth screens show a clear "Supabase not configured" state instead of crashing. Demo review often happens on a laptop with no `.env`.

---

## 6. Design system, briefly

- Tokens as CSS custom properties, consumed by Tailwind: `--navy #142B45`, `--forest #1E6653`, `--ivory #F8F7F2`, `--gold #C49B58`, `--ink #202C39`. Neutrals derived from navy, not grey-blue defaults.
- Manrope for headings, Inter for body, **self-hosted via `@fontsource`** (npm, free). No Google Fonts CDN: it is an extra third-party dependency, a privacy question for an education product, and a render-blocking request at demo time.
- shadcn/ui components vendored into `src/components/ui` (their model), pinned dependency versions. Editorial spacing scale, generous whitespace, max-width text column, `text-wrap: balance` on headings.
- Motion used for entrance and state transitions only, always wrapped in `prefers-reduced-motion`. No gradient meshes, no glass panels.
- Mobile-first: 360px up. Tap targets ≥44px, visible focus rings, one `<h1>` per page, labelled form controls, `aria-live` for filter result counts and form status.
- Every list view has loading, empty and error states — including the static-data views, because Phase 3 replaces them with network calls and the states should already exist.

---

## 7. Demo content rules

- 10 fictional schools, `is_demo = true`, with a visible label on the profile page and a site-wide banner in the footer area. Names, cities and fee bands invented; nothing resembling a real school's identity.
- No verification badges, no reviews, no ratings, no rankings, no "98% placement" style statistics, no testimonials, no partner logos. The credibility of this prototype rests on the admissions flow being real, not on invented social proof. If a UI element needs social proof to work, the design is wrong.
- `README.md` carries a clear non-affiliation statement, and so does `/about`.

---

## 8. Risks

| # | Risk | Mitigation |
|---|---|---|
| 1 | Scope exceeds 2–3 days | Phase order locked, cut order agreed up front (section 2). Each phase ships and stops. |
| 2 | Deploy needs a merge to `main` | PR at the end of every phase; you merge; I verify the live URL afterwards. Also add `workflow_dispatch` so a deploy can be retriggered without a commit. |
| 3 | Redirect URL mismatch kills login | Documented setup step + explicit error surface in the UI + verified with a real login before I claim Phase 2 works. |
| 4 | Supabase's built-in email service is rate-limited and meant for testing | Turn off email confirmation while demoing (documented), or pre-confirm accounts in the dashboard. Password reset is the one flow that genuinely needs email; I will test it and state plainly if it is unreliable on the free tier. |
| 5 | Free-tier project may pause when idle | Note in README: open the project dashboard the day before the interview. Phase 1 has no backend, so the public site never depends on it. |
| 6 | RLS recursion / accidental over-exposure | `private` schema helpers, default-deny, and an explicit adversarial test list (see Phase 5) that proves a parent cannot read another parent's enquiry. |
| 7 | Tailwind / shadcn version churn | Pin versions in `package.json`, commit the lockfile, vendor UI components, no post-install network magic in CI. |
| 8 | Playwright flakiness and slow CI | Smoke suite only (≈6 tests) against a built preview, reduce-motion enabled, role/label selectors, no arbitrary sleeps. Vitest carries the real logic coverage. |
| 9 | Honesty drift under time pressure | Demo labels are structural (`is_demo`, banner component), not something to remember; no invented statistics anywhere. |
| 10 | Browser-side rules cannot enforce anything | All permission checks live in RLS; the UI gates are described as convenience only, and I will say so in the README. |

---

## 9. Definition of done, per phase

| Phase | Done means |
|---|---|
| 0 | This document, approved by you. |
| 1 | Home, search with working URL-synced filters, 10 demo school profiles, compare, about, 404. Keyboard-navigable, mobile-checked at 360px, `npm run build` clean, typecheck clean, deployed and verified on Pages. **No Supabase dependency.** |
| 2 | SQL migrations in `supabase/migrations/`; you run them; signup creates a parent; role cannot be changed by the user; RLS on every table; sign-in/out/reset flow tested against the real project. |
| 3 | Enquiry saved to the DB with validation, then visible to parent, school (own school only) and admin; status changes append an audit event; empty/loading/error states everywhere. |
| 4 | Agent sees only referred enquiries; recommendation scores are explained field-by-field and unit-tested. |
| 5 | Vitest + Playwright suites green in CI; adversarial RLS checks run against live Supabase with two accounts and recorded in the README; security review written; demo script timed to 5 minutes. |

---

## 10. What I need from you, and when

**Now (to approve Phase 0):** approval of this plan, and the scope cut in section 2 — or your counter-proposal.

**Before Phase 2:** create the Supabase project and send me only the project URL and the anon/publishable key. (Both are public by design. Do not send the `service_role` key or any password.) Confirm `main` is where merges land.

**Before Phase 3:** tell me which school each demo partner account belongs to, and create the demo users in the Supabase dashboard — I will give you exact email addresses and roles. Say if you want different school names or cities from the ones I invent.

**Before Phase 5:** the Pages URL, so I write the demo script against the real deployment.
