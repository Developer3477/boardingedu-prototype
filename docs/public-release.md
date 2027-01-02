# Pre-share verification — public preview link

Written before handing the URL to anyone, for the state of branch
`arena/b3b4bd52-boardingedu-prototype` at **`4f2256b`**. Every row below says
how it was checked; rows I could not check say so.

## The URL

- **Stable branch alias:** `https://boardingedu-prototype-git-arena-b3b4bd52-boardi-44e66d-edu-ce9e.vercel.app`
  — always resolves to the newest deployment of this branch.
- **This exact build:** `https://boardingedu-prototype-10zrc124b-edu-ce9e.vercel.app`
  (deployment `dpl_7AMpRnZdhxbbhq2T44nTDQ3GuPLJ`, READY, built from `3632b4a`).
- Production (`boardingedu-prototype-five.vercel.app`) still serves `main` at
  `14f6a3b`. **Nothing was merged or promoted for this.**

The branch has moved past `4f2256b`: `6ec3b12` made the pages that used to
advertise "Create an account" honest now that sign-ups are closed, and `3632b4a`
fixed a test mock that `6ec3b12` broke. Both are CI-tested and both are on the
link above. Production still serves `main` at `14f6a3b`.

## 1. Does the deployment contain all of PR #11?

| Check | Result |
| --- | --- |
| Deployment commit (`meta.githubCommitSha` from the Vercel project record) | `4f2256b66c358ba6d471a9c285b6fc4d2cb2843e` |
| Branch head (`git rev-parse HEAD`) | `4f2256b66c358ba6d471a9c285b6fc4d2cb2843e` — **identical** |
| Deployment state | `READY` (built 2026-01-02, after the last push) |
| PR #11 head | `4f2256b`, `MERGEABLE`, open |
| CI on the commit now deployed | run `53305097744` @ `3632b4a` — typecheck, 249 Vitest, migrations 79/79, build **pass**; Playwright **pass** |
| CI on the code this section first checked | run `53302890985` @ `4f2256b` — the same four gates, **pass** |

Vercel builds one deployment per commit, so an identical SHA is the same
source, the same install and the same build.

## 2. Accounts, enquiries and dashboards

Checked against the hosted project `kejgfsfqkpxdpavfwuvv`, not against fixtures.
Everything below was run today, after sign-ups were closed.

| Check | Result |
| --- | --- |
| Auth provider | Email on, phone off, **sign-ups closed** (`disable_signup = true`), auto-confirm on, refresh-token rotation on, JWT 3600 s, reuse interval 10 s |
| Redirect allow-list | Includes `https://*-edu-ce9e.vercel.app/**`, so the preview host is an accepted target for sign-in and password reset |
| Existing accounts | 5 rows in `auth.users`: `parent` ×2, `school` ×1, `agent` ×1, `admin` ×1 — every one email-confirmed, password set, not banned, not deleted, one `email` identity each. **Untouched by the change** |
| A real sign-in | `last_sign_in_at` on the owner's account reads `2027-01-02 08:48:08Z` — a password sign-in against this project actually happened |
| Policies | 22 RLS policies across 7 tables, row-level security on for all 7 |

### Who can see and do what (measured, role by role)

Each row was produced by setting the role and the JWT claims and counting what
came back; nothing was inferred from the SQL.

| Acting as | Enquiries it can see | Other enquiries | Notes it can see | Other rows |
| --- | --- | --- | --- | --- |
| `anon` | **refused at the grant level** — `42501 permission denied for table enquiries` | — | — | `schools` SELECT only (11 rows) |
| parent (`demo.parent`) | 2, both their own | **0** | **0** (1 status change, no notes) | own profile only, 11 schools, 0 agents |
| school (`demo.school`, one school) | 1, that school's | **0** | 1 | own profile, its own staff row, 11 schools |
| agent (`demo.agent`) | 1, assigned to them | **0** | 3 | own agent row, 11 schools, 0 staff rows |
| admin (`demo.admin`) | 2, every one | n/a | 3 | 5 profiles, 11 schools, 1 active agent |

The read models agree with the policies: `list_enquiries` returns 2 / 1 / 1 / 2
rows for parent / school / agent / admin, `get_enquiry_detail` returns 0 rows for
an enquiry the caller may not see, and `list_active_agents` refuses an agent
(that list exists to assign work, which an agent does not do).

### What the grants refuse

| Attempt | Result |
| --- | --- |
| `anon` inserts an enquiry | `42501 permission denied for table enquiries`, and `has_any_column_privilege` is false — **closed at the grant level, not only in the UI** |
| parent sets `profiles.role = 'admin'` on their own row | `42501 permission denied for table profiles` — the column is not granted at all |
| parent updates `enquiries.status` directly | `42501 permission denied for table enquiries` — status moves only through `set_enquiry_status` |
| `authenticated` on `enquiries` | SELECT, plus INSERT on exactly seven columns (`parent_id, school_id, student_name, student_grade, message, contact_email, contact_phone`). No UPDATE, no DELETE, table-level INSERT false |
| `authenticated` on `enquiry_events` | SELECT, plus INSERT on `enquiry_id` and `note` only |

### The live workflow, re-run after the change

parent insert → admin assign → agent status change → parent reads back
`contacted` with **0 staff notes** → rows deleted, enquiry count back to 2. The
two rows left are the original demo enquiries, both `Demo Parent`'s.

### One side effect of the settings API, disclosed

The auth-config call is a full replace, and five fields the tool does not expose
came back at their defaults rather than their previous values:
`rate_limit_email_sent` was `2` and is now unset (platform default), and
`security_captcha_provider` (`hcaptcha`), `sms_provider` (`twilio`),
`sessions_inactivity_timeout` and `sessions_timebox` (`0`) are now unset too.
None of them changes behaviour while captcha and phone auth are off and sessions
have no time limit; the email limit only ever applied to confirmation mail, which
a closed sign-up no longer sends. Say the word and I will set them back exactly.

## 3. Secrets and credentials

| Check | Result |
| --- | --- |
| `git grep` for `service_role`, `sb_secret_`, `SUPABASE_SERVICE` | Only documentation warnings — no key |
| Full git history (`git log -S`) | No `sb_secret_` ever committed; the only `service_role` hits are prose |
| `.env` in the repo | Absent; `.gitignore` covers `.env` and `.env.*` |
| A production build with the same public variables | Exactly **one** key in the output bundle, of type `sb_publishable_` |
| `sb_secret_` inside the bundle | One hit, and it is Supabase's own code: `e.startsWith('sb_publishable_') \|\| e.startsWith('sb_secret_')`, a format check, not a value |
| Vercel environment variables | Four, all `VITE_*`: project URL, anon/publishable key, base path, site origin. No service-role key exists there |
| Demo account passwords | **Not in the repository.** Emails are documented; the password is yours and was never committed |

## 4. Does the URL open without a Vercel sign-in?

**Not verifiable from this sandbox.** Outbound network access here is limited to
GitHub, npm and PyPI, so I cannot fetch the deployment or open an incognito
window. What I can read is the project's own setting:

```
ssoProtection: { deploymentType: "all_except_custom_domains" }
```

That was Vercel Authentication switched on, which meant everyone including
incognito visitors got Vercel's login page.

**Update: it is now off.** The project record reads

```
ssoProtection: null
```

so the deployment is no longer behind a Vercel session. What I still cannot do
from here is open it: outbound access to `*.vercel.app` is blocked in this
sandbox, so the first look in a browser is yours. There is no other gate on the
project — no password protection and no trusted-IP rule — and
`gitForkProtection: true` only governs deployments built from forks.

## 5. Things a public visitor can do — read before sharing

- **Browse, and nothing else that writes.** Sign-ups are closed, so no new
  account can be created, and `anon` has no write grant on any table. A visitor
  cannot send an enquiry, shortlist a school, or touch a record.
- **Not escalate, even if they had an account.** Public sign-up created `parent`
  only; the profile `UPDATE` grant covers `full_name`, `phone`, `city` and
  nothing else. School, agent and admin roles are set by you in SQL.
- **Not read other people's enquiries.** Verified row by row above.
- **See fictional data only.** Every listing carries a demo label; there are no
  ratings, reviews or invented fees anywhere.
- **Not sign in as the demo accounts** unless you share that password. The emails
  are documented in `supabase/README.md`; the password is not, and it is not in
  the bundle or the history either.

## 6. Without an account, versus with one

This is the line to draw when you hand the link to somebody.

| Works for anyone, with no sign-in | Needs an existing demo account |
| --- | --- |
| Home, About, the four-page journey story | Sending an enquiry from a school page |
| `/schools` with search, filters, fee bands, boarding type and country filter | The parent dashboard: your enquiries, their status, the school's reply |
| School detail pages, photo galleries, the demo label on every listing | The shortlist and `/compare` (a stored list belongs to an account) |
| The matching quiz and its shortlist result | The school board: every enquiry for one school, notes, status moves |
| Light / dark / system theme, keyboard use, reduced motion | The agent board: enquiries assigned to that agent |
| The WhatsApp-style contact links and every guide | The admin board: all enquiries, assign an agent, every note |
| `/signin`, `/forgot-password` (both still work) | Account details at `/app` |

Signed-out visitors who land on `/signup` now get a page that says accounts are
closed, lists what still works, and offers the sign-in route — instead of a form
that would answer `signup_disabled`. The header drawer drops its "Create an
account" link, and the enquiry page keeps "Sign in" while dropping its
"Create a parent account" button. All three read the project's state at runtime,
so reopening sign-ups needs no deploy.

## Known limitations of this build

- No human has reviewed it on a screen; there are no screenshots in this repo
  and no Lighthouse or field data.
- Chromium only in CI. iOS Safari is untested.
- `three.js` is a deferred 169.6 KB gzip chunk; it is skipped entirely under
  reduced motion, below 640px, or with data saver on.
- The walking-journey figure and the pinned horizontal rail are desktop-only
  alternatives by design: below `lg` the journey is a normal list with a sticky
  step marker.
- Accounts, enquiries and dashboards need the Supabase environment; the GitHub
  Pages mirror builds without it and therefore shows those features switched off.
