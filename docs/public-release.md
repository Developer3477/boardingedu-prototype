# Pre-share verification — public preview link

Written before handing the URL to anyone, for the state of branch
`arena/b3b4bd52-boardingedu-prototype` at **`4f2256b`**. Every row below says
how it was checked; rows I could not check say so.

## The URL

- **Stable branch alias:** `https://boardingedu-prototype-git-arena-b3b4bd52-boardi-44e66d-edu-ce9e.vercel.app`
  — always resolves to the newest deployment of this branch.
- **This exact build:** `https://boardingedu-prototype-f554ei0zy-edu-ce9e.vercel.app`
  (deployment `dpl_CW1EgkCa3preyxo2yQePNCMsrXdF`, READY, built from `4f2256b`).
- Production (`boardingedu-prototype-five.vercel.app`) still serves `main` at
  `14f6a3b`. **Nothing was merged or promoted for this.**

Every commit after `4f2256b` on this branch is documentation only — the theme
document, this file, the README index row. Vercel rebuilds the alias on each push
so the link keeps serving the branch, and the code behind it does not change.

## 1. Does the deployment contain all of PR #11?

| Check | Result |
| --- | --- |
| Deployment commit (`meta.githubCommitSha` from the Vercel project record) | `4f2256b66c358ba6d471a9c285b6fc4d2cb2843e` |
| Branch head (`git rev-parse HEAD`) | `4f2256b66c358ba6d471a9c285b6fc4d2cb2843e` — **identical** |
| Deployment state | `READY` (built 2026-01-02, after the last push) |
| PR #11 head | `4f2256b`, `MERGEABLE`, open |
| CI on that commit | run `53302890985` — typecheck/tests/migrations/build **pass**, Playwright **43 passed**, Vercel **pass** |

Vercel builds one deployment per commit, so an identical SHA is the same
source, the same install and the same build.

## 2. Accounts, enquiries and dashboards

Checked against the hosted project `kejgfsfqkpxdpavfwuvv`, not against fixtures.

| Check | Result |
| --- | --- |
| Auth provider | Email enabled, sign-ups enabled, **auto-confirm on** (so a reviewer's new account works without a mailbox), refresh-token rotation on, JWT 3600 s |
| Redirect allow-list | Includes `https://*-edu-ce9e.vercel.app/**`, so the preview host is an accepted redirect target for sign-in and password reset |
| Seeded roles | `parent` ×2, `school` ×1, `agent` ×1, `admin` ×1; 1 active agent; 1 school-staff assignment |
| Row-level security | 22 policies across 7 tables; `anon` cannot read `enquiries`; `authenticated` has no `UPDATE` grant on `enquiries` (status moves only through `set_enquiry_status`) |
| Live enquiry workflow, re-run today | parent insert → admin assign → agent status change → **parent sees `contacted`, 0 staff notes** → test rows deleted, enquiry count back to 2 |
| Data left behind | Two original demo enquiries only, both belonging to `Demo Parent` |

**Not verified:** a human clicking `/signin` and walking the four dashboards.
There is no browser in this sandbox. The database half is verified role by role;
the UI half is covered by unit tests and by CI smoke tests of the routes.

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

That is Vercel Authentication switched on, which means **until it is turned off,
everyone including incognito visitors gets Vercel's login page**. Turning it off
(Project → Settings → Deployment Protection → Vercel Authentication → Disabled)
is the step that makes the link public. After it is off I can re-read the project
record and confirm `ssoProtection` is `null`.

## 5. Things a public visitor can do — read before sharing

- **Create a parent account.** Sign-ups are open and auto-confirmed. That is the
  intended behaviour for a review link, but anyone can register and submit an
  enquiry, and those rows land in your admin dashboard. Say the word and I will
  turn sign-ups off (`disable_signup`) so the link becomes browse-only.
- **Not escalate.** Public sign-up creates `parent` only; the profile `UPDATE`
  grant covers `full_name`, `phone`, `city` and nothing else. School, agent and
  admin roles are set by you in SQL.
- **Not read other people's enquiries.** Verified above, row by row.
- **See fictional data only.** Every listing carries a demo label; there are no
  ratings, reviews or invented fees anywhere.
- **Not sign in as the demo accounts** unless you share that password. The emails
  are documented in `supabase/README.md`; the password is not.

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
