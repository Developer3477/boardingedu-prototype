# Institute registration

A school office asks to be listed on Global Boardings, or asks to take over a listing that is
already on the site. An administrator reads the request and records a decision. **The request is
the whole feature**: approving it does not create an account and does not publish a listing.

That is a deliberate limit, and it comes from two facts about this project:

1. Making a `school`-role user needs the service-role key, which never reaches a browser.
2. `public.schools` has eighteen `NOT NULL` columns (region, boarding type, fee band, grades, ratio,
   campus size, summary…). A public form would have to invent answers, and this project does not
   invent school facts.

So the last step stays with the project owner, in SQL, and is written down below.

## What a school sends

| Field | Notes |
| --- | --- |
| `institute_name` | 2–160 characters, as the school states it |
| `city`, `state` | free text, 2–80 characters |
| `website` | optional, and only `http(s)://` — the check constraint refuses anything else |
| `contact_name`, `contact_role` | the person writing, not an office in general |
| `contact_email` | where the decision goes |
| `contact_phone` | optional |
| `listing_interest` | `claim` (a listing here is theirs) or `new` (they are not listed) |
| `claimed_slug` | a hint for the reviewer when `claim`; never joined against `schools` |
| `message` | optional, ≤ 2000 characters |

The form is on `/register-institute`. It needs a signed-in account, because the request carries an
office's contact details and because the submitter should be able to see the decision. Public sign-up
is closed on the hosted project (`disable_signup = true`), so in practice the request comes from an
account that already exists — a principal who is also a parent, or an account the owner made.

The review queue is `/app/admin/institutes`, inside the admin role gate.

## The database

`supabase/migrations/0007_institute_registration.sql` adds:

- `public.application_status` — `new`, `reviewing`, `approved`, `declined`.
- `public.institute_applications` — the request, who sent it (`submitted_by`), the decision
  (`status`, `review_note`, `reviewed_by`, `reviewed_at`), and `created_school_id` for the listing it
  eventually becomes.
- Two indexes: `(status, created_at desc)` for the queue, `(submitted_by, created_at desc)` for the
  submitter's own list.
- The shared `private.touch_updated_at()` trigger.

Access rules, all enforced by Postgres:

| Rule | How |
| --- | --- |
| A submitter can only file in their own name | insert policy: `submitted_by = auth.uid()`, `status = 'new'`, review fields `null` |
| A submitter cannot approve themselves | the insert/update column grants do not include `status` or the review fields for the facts they send; the update policy is `private.is_admin()` |
| A submitter cannot edit the facts after filing | `update` is granted only on `status, review_note, reviewed_by, reviewed_at, created_school_id`, and only the admin policy passes |
| A school's contact details are not public | select policy: `submitted_by = auth.uid() or private.is_admin()` |
| Anonymous visitors see nothing | no `SELECT` or `INSERT` grant to `anon`; the table is `revoke all` then granted per column |
| Nobody deletes a request | no `DELETE` grant and no `DELETE` policy — deleting is the owner's job |

`scripts/verify-migrations.mjs` exercises all of that against `pglite`, including the two negative
cases that matter most: a request filed in somebody else's name, and a submitter approving their own.

## The manual final step (owner only, service role)

When a request is approved, the decision is recorded but nothing else has happened. Two things finish
the job, and both need the service-role key — the Supabase dashboard's SQL editor or an admin script,
never a browser:

1. **Create the user** with the Supabase dashboard (Authentication → Users → Add user), or the Admin
   API. Do not put the password in this repository or in a ticket.
2. **Promote and map it** in SQL:

```sql
-- Replace the email and the school slug with the real ones.
update public.profiles
   set role = 'school'
 where id = (select id from auth.users where email = 'office@example.org');

insert into public.school_staff (user_id, school_id)
values (
  (select id from auth.users where email = 'office@example.org'),
  (select id from public.schools where slug = 'the-listing-slug')
)
on conflict (user_id) do update set school_id = excluded.school_id;
```

If the request was for a **new** listing, the listing is created first (only with facts the school
stated, and labelled as the school's own data), then the two statements above, then:

```sql
update public.institute_applications
   set created_school_id = (select id from public.schools where slug = 'the-listing-slug')
 where id = 'the-application-id';
```

Tell the school how to sign in. Nothing is emailed automatically: this prototype sends no mail.

## Not included

- No self-serve school accounts, and no way to re-open public sign-up from the UI.
- No automatic verification of a `claim` — the reviewer checks it by hand against the listing and the
  school's own site.
- No email notification, no file uploads, no ownership transfer of an existing listing inside the app.
- No seeded demo applications. The queue is empty until somebody real sends one.

## Reversing it

```sql
drop table if exists public.institute_applications;
drop type if exists public.application_status;
```

Then remove `/register-institute`, `/app/admin/institutes`, the `src/lib/instituteApplications.ts`
module and this file. Nothing else references the table.
