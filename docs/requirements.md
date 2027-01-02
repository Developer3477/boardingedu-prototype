# Requirements

What this prototype is for, who it is for, and what it deliberately refuses to do. Written as the
brief I set for myself at the start, then kept up to date as the build moved.

## 1. The problem

Choosing a boarding school in India is a research problem disguised as a sales conversation. Parents
compare fees, boards, boarding types, class sizes and locations across schools whose websites each
describe themselves in different words. Enquiries are then sent as emails or web forms into a void:
nobody can say what happened to an enquiry, and schools cannot see how many families are waiting.

Three groups are badly served by that:

- **Parents** cannot compare schools on facts, and cannot tell whether an enquiry was received.
- **Schools** receive enquiries from many channels with no shared record and no status.
- **Education agents** send families to schools and keep the whole relationship in a phone.

## 2. Who the prototype is for

| User | What they need | What this build gives them |
| --- | --- | --- |
| Parent or guardian | Search, compare, enquire, and a record of what happened | Filterable directory, side-by-side compare, rule-based quiz, saved enquiry with a status trail |
| School staff | The enquiries for their own school, and a way to move them on | Lead board by status, assignment to an agent, status changes, notes |
| Education agent | The families they referred, and a place to record a recommendation | Assigned leads, notes, status changes, quiz link to score schools for a family |
| Administrator | Oversight without becoming a superuser | Read access to every enquiry, search and status counts, no write powers over leads |

## 3. Scope that was fixed from the start

- **Stack:** React 19, Vite, strict TypeScript, React Router, Tailwind, shadcn-style components built
  on Radix, Motion, Lucide, Supabase (Postgres, Auth, row-level security), Vitest, Playwright,
  GitHub Actions, GitHub Pages mirror + Vercel canonical.
- **Design language:** navy `#142B45`, forest `#1E6653`, ivory `#F8F7F2`, gold `#C49B58` used
  sparingly, text `#202C39`; Manrope headings, Inter body; spacious editorial layout; mobile first;
  accessible.
- **Rules of evidence:** no fake testimonials, no invented statistics, no star ratings, no
  "verified" badges. Schools are fictional and labelled as demo data everywhere they appear.

## 4. Functional requirements

### Public site (no account, no Supabase)

1. Directory of 8–12 fictional schools with filters for board, boarding type, gender, state, fee
   band, classes offered and scholarships. Filter state lives in the URL so a view can be shared.
2. A profile per school: fees, grades, boards, class size, languages, facilities, admission note,
   key-date windows, location, and a working route into the enquiry form.
3. Compare up to three schools side by side, stored in the browser, shareable by link.
4. A rule-based "find my school" quiz: answers live in the URL, every score is explained, no result
   claims quality.
5. Public pages must render and work with **no Supabase configuration at all** — the client may be
   `null`, and no public page may await Supabase before painting.

### Accounts and enquiries

6. Email + password sign-up and sign-in using PKCE. Public sign-up creates **parents only**.
7. A parent can send an enquiry for a school without an account, then track it from their dashboard.
8. A parent sees the status trail of their own enquiry and **never** a staff note.
9. Staff move an enquiry forward through a fixed status order (or straight to closed); agents add
   notes; administrators read.

### Dashboards

10. Parent, school, agent and administrator dashboards, each showing only what the database allows.
11. Live boards refresh on focus and on a 20 s timer, and keep the last good data when a poll fails.

## 5. Non-functional requirements

- **Permissions in the database.** Row-level security and grants decide what can be read and
  written. The interface may hide a control, but hiding is never the enforcement.
- **Only two secrets reach the browser:** the Supabase URL and the publishable/anon key. No
  `service_role` key anywhere, and no password committed.
- **No dead controls.** Every visible button and form does something real, with loading, empty and
  error states.
- **Accessible:** keyboard reachable, visible focus, labelled controls, contrast checked, reduced
  motion respected, semantic headings.
- **Honest copy.** Demo data is labelled. Nothing claims a rating, a review, a verification or an
  outcome.

## 6. Explicitly out of scope

Listed so their absence is a decision rather than an omission:

- Real school data, real fees, real deadlines, or any verification of them.
- Ratings, reviews, pass rates, placement statistics.
- Agent commission or referral payments.
- Email or SMS notifications (status changes are visible in the dashboards only).
- Payments, document upload, video interviews, i18n, dark mode.
- Multi-school tenancy beyond "a school account sees its own school".

## 7. Acceptance criteria for the finished prototype

| # | Criterion | Status |
| --- | --- | --- |
| 1 | Directory, profiles, compare and quiz work with no Supabase configuration | Met — covered by tests and a production build |
| 2 | An enquiry reaches the database, is readable by the school, its agent and admins, and by nobody else | Met at the SQL level (79 rules); see `docs/test-plan.md` for what was and was not run against the hosted project |
| 3 | A parent can follow their own enquiry's status and cannot read staff notes | Met at the SQL level |
| 4 | A deactivated agent loses access to leads | Met at the SQL level |
| 5 | Every public route has a unique title, description and canonical URL | Met — prerendered and asserted by tests |
| 6 | The site works deep-linked on both hosts | Met — prerendered files plus `404.html` shell; verified with a Pages-style static server |
| 7 | Reduced motion is honoured and the opening sequence is skippable | Met — covered by tests |
