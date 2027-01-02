# Database setup

Everything the app needs in Supabase is in `supabase/migrations/`, as seven SQL
files. **You run them; nothing here runs itself.** There are no passwords, keys
or secrets in this folder, and no `service_role` key is used anywhere in the
project.

The project is `kejgfsfqkpxdpavfwuvv` (region `ap-south-1`). The frontend only
ever holds the project URL and the publishable (anon) key.

**Current state of that project:** all seven migrations are applied, 11 schools are
seeded, the four demo accounts exist with their roles, and 25 policies are in
place. `0007` added `institute_applications` with three of them, and the table is
empty — no demo requests were invented. The access rules were then exercised against it, role by role, with the
results in [`../docs/test-plan.md`](../docs/test-plan.md) §6. Two demo enquiries
exist there from that run — they belong to `demo.parent@example.com` and are what
the school, agent and admin boards show on an empty database. Everything below is
still the procedure to reproduce it from scratch.

---

## 1. Run the migrations, in this order

Supabase dashboard → **SQL Editor** → *New query* → paste one whole file → **Run**.
Then the next file. Order matters.

| # | File | What it creates |
|---|------|-----------------|
| 1 | `migrations/0001_schema.sql` | the `private` schema, the four roles (`parent`, `school`, `agent`, `admin`), and the seven tables |
| 2 | `migrations/0002_helpers.sql` | helper functions, safety triggers, and the four RPCs the app may call |
| 3 | `migrations/0003_rls.sql` | grants and Row Level Security policies |
| 4 | `migrations/0004_seed_schools.sql` | the 11 fictional demo schools |
| 5 | `migrations/0005_agent_lifecycle.sql` | agent deletion, deactivated agents losing their leads, and the parent's view of an enquiry's history |
| 6 | `migrations/0006_enquiry_queries.sql` | `list_enquiries()` and `enquiry_status_counts()` for the dashboards |
| 7 | `migrations/0007_institute_registration.sql` | `institute_applications`: a school asks to be listed or to claim a listing; an administrator records the decision. **No account and no school row is created by approving** — see [`../docs/institute-registration.md`](../docs/institute-registration.md) |

Each file is written to be re-runnable, so if step 3 reports an error you can
fix the cause and run it again without redoing steps 1–2.

If you have already run 0001–0006, you only need to run **0007**. If you have
already run 0001–0004, run **0005**, **0006**, then **0007** — each is additive
and safe on a database that already holds data.

Expected result of each run: **Success. No rows returned.**

If you get an error, send me the message and the file name — the error text
names the exact line.

## 2. Check it worked

Run this in the SQL Editor. It should return 11 schools, and one row per policy.

```sql
select count(*) as schools from public.schools;

select schemaname, tablename, policyname
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
```

## 3. Create the four demo accounts

Public signup (`/signup` in the app) creates **parents only** — the database
forces that, whatever the request says. The other three roles are made by you.

**Step A — create the users.** Dashboard → **Authentication → Users → Add user**.
Use *Create new user* with **Auto Confirm User** switched on, and a password you
choose. Do not put that password in the repo or in a file here.

| Role | Suggested email |
|------|-----------------|
| Parent | `demo.parent@example.com` |
| School staff | `demo.school@example.com` |
| Education agent | `demo.agent@example.com` |
| Admin | `demo.admin@example.com` |

Four users in one go is inside the free plan's email limits because the
dashboard's *Add user* does not send any email. If you would rather use
`/signup` in the app, it does send one confirmation email per user — the free
plan allows only a handful per hour, so create them one at a time and confirm
from the inbox.

**Step B — give them their roles.** Open `supabase/demo-roles.sql`, put the four
addresses and the school you want the staff account to manage, and run it. It
sets `profiles.role`, maps the school staff account to that school, and creates
the agent profile row. It changes no passwords and stores no emails beyond the
one insert it performs.

**Step C — sign in.** Use `/signin` with those addresses. Each account lands on
its own dashboard.

## 4. Point the app at the project

Two public values, one for the app and one for Supabase's own settings:

1. **Local build or Pages build.** Set `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY` — in `.env` locally (copy `.env.example`), or as the
   repository variables the deploy workflow maps into the build. The publishable
   key is safe in a browser bundle; RLS is the security boundary.
2. **Supabase → Authentication → URL Configuration.**
   * *Site URL*: the canonical origin, e.g. `https://boardingedu-one.vercel.app`
     (or `https://developer3477.github.io/boardingedu-prototype/` while the
     mirror is what you are testing).
   * *Redirect URLs*: the app routes with `BrowserRouter`, so these are real
     paths, not `#/` fragments:
     * `https://<canonical-origin>/reset-password`
     * `https://<canonical-origin>/app`
     * `https://developer3477.github.io/boardingedu-prototype/reset-password`
     * `https://developer3477.github.io/boardingedu-prototype/app`
     * `http://localhost:5174/reset-password` and `http://localhost:5174/app`

   Without those, confirmation and reset emails land on a URL Supabase refuses,
   and the only symptom you see is an error after clicking the link. The code
   builds these URLs in `authRedirectUrl()` (`src/lib/authMessages.ts`) and a
   test pins the shape for both a domain root and a sub-folder build.

No `service_role` key is used anywhere in this project.

## 5. Why the public site still works without Supabase

The public pages (`/`, `/schools`, `/schools/:slug`, `/compare`, `/about`) read
`src/data/schools.ts` and never await a Supabase call. The Supabase client can be
`null` — if `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are missing, or the
project is paused or over quota — and the public site still renders, filters and
compares. Only the signed-in dashboards need the database, and they show an
error state instead of a blank screen.

## 6. What was actually tested

SQL cannot be run from my sandbox against your project — I have no `psql` and no
credentials for it. So:

* **Run:** `npm install --no-save @electric-sql/pglite` then
  `node scripts/verify-migrations.mjs`. This executes all seven files, in order,
  against a real Postgres 17 compiled to WebAssembly, re-runs them to prove they
  are re-runnable, creates six test users (two parents, staff of two different
  schools, an agent, an admin) and checks **95 access rules** — including that a
  parent cannot read another parent's enquiry, that school Y's staff cannot read
  school X's enquiry, that an agent sees only what is assigned to them, that a
  role cannot be promoted through the API, that a forged enquiry event is stored
  as an honest note, and that a school office can file a registration request but
  cannot approve its own or delete anybody's. Last run: **95 passed, 0 failed.**
* It is not part of `npm test` (it needs a WASM build of Postgres) but it *is* in
  CI, and PGlite is a declared devDependency.
* It is a close imitation of Supabase, not Supabase — so the seven files were also
  applied to the hosted project, and the result was checked there directly: the
  table exists with RLS on, three policies (`insert_self`, `select_own`,
  `update_admin`), `authenticated` granted `SELECT` on the table and `INSERT` on
  12 columns / `UPDATE` on 5, `anon` granted nothing, no `DELETE` anywhere, and
  zero rows.

## 7. The rules the database enforces

| Who | Can do | Cannot do |
|-----|--------|-----------|
| Anyone (not signed in) | read published schools | read enquiries, profiles or anything else |
| Parent | create an enquiry, read their own enquiries, edit their own name/phone/city, keep a shortlist, follow the **status history** of their own enquiry | read another parent's enquiry, change a status or an assignee, read **staff notes** (only events that are not notes are visible to them), change their role |
| School staff | read and act on their own school's enquiries, add notes, move status, assign an agent, list active agents | see another school's enquiries, edit schools, read agent contact details |
| Education agent | read and act on enquiries assigned to them **while their profile is active** | see unassigned enquiries, assign anything, deactivate themselves, keep access after being deactivated |
| Admin | everything, including school edits, creating agents, and every institute registration request with its contact details | change a role through the app — roles are set in this SQL Editor |
| Any signed-in account (a school office included) | file an institute registration request in their own name, read their own requests and the decision on them | approve their own request, edit the facts after filing, read anybody else's request, or delete one |

**Deleting an agent account** (dashboard → Authentication → Users → delete) is safe: the
enquiries they held are unassigned first, each one gets an `unassigned` event saying
why, and their older `assigned` events stay in the thread with the agent's name in the
note. Before 0005 that delete failed outright — first on `enquiries_assignment_pair`,
and then, once that was fixed, on `enquiry_events_kind_shape`.

Two layers back every rule up: the `GRANT` decides which *columns* a role may
write, and RLS decides which *rows*. `enquiries.status` has no `UPDATE` grant at
all, so the only way to move it is `public.set_enquiry_status()`, which checks
access, enforces a forward-only flow, and writes an audit event.

## 8. The RPCs the app calls

| Function | Called from | Refuses when |
|----------|-------------|--------------|
| `set_enquiry_status(enquiry_id, status, note)` | school, agent, admin | not your enquiry, or the move is backwards (a closed enquiry cannot be reopened) |
| `assign_enquiry(enquiry_id, agent_id)` | school, admin | you are not staff/admin, the target is not an `agent`, or the agent is inactive |
| `list_active_agents(search)` | school, admin | you are anyone else; returns active agents only, without email addresses |
| `get_enquiry_detail(enquiry_id)` | parent, school, agent, admin | not yours; returns an empty result rather than an error |
| `list_enquiries(status, school, search)` | every dashboard | rows outside your access are filtered out, not redacted — filters cannot be used to reach another school |
| `enquiry_status_counts()` | every dashboard | returns only the statuses you can see |
