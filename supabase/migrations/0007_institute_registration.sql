-- =============================================================================
-- Global Boardings — Phase 4, step 7 of 7
--
-- Institute registration.
--
-- A school office asks to be listed, or asks to take over a listing that is
-- already on the site; an administrator reviews the request and records the
-- decision. What this deliberately does NOT do is create an account: a
-- school-role user needs the service-role key, which never reaches a browser,
-- so the last step — create the user, set role='school', insert school_staff —
-- stays with the project owner and is written down in
-- docs/institute-registration.md.
--
-- Why a request and not a `schools` row: public.schools has eighteen NOT NULL
-- columns (region, boarding type, fee band, grades, campus acres, a summary…).
-- Letting a form write one would mean inventing the answers, and this project
-- does not invent school facts. The application carries only what the school
-- knows about itself.
--
-- Sign-ups are closed on the hosted project, so in practice a request comes
-- from a signed-in account that already exists — a principal who is also a
-- parent, or an account the owner made. `submitted_by` records who it was.
-- =============================================================================

do $$
begin
  if not exists (select 1 from pg_type where typname = 'application_status') then
    create type public.application_status as enum ('new', 'reviewing', 'approved', 'declined');
  end if;
end $$;

comment on type public.application_status is
  'Where an institute registration request has got to. Approval is a decision, not an account.';

create table if not exists public.institute_applications (
  id               uuid primary key default gen_random_uuid(),
  institute_name   text not null check (char_length(btrim(institute_name)) between 2 and 160),
  city             text not null check (char_length(btrim(city)) between 2 and 80),
  state            text not null check (char_length(btrim(state)) between 2 and 80),
  -- Optional, and only ever http(s): a submitted link is rendered as text, but a
  -- scheme check is a cheap way to keep javascript: out of the data set.
  website          text check (website is null or website ~ '^https?://[^[:space:]]+$'),
  contact_name     text not null check (char_length(btrim(contact_name)) between 2 and 120),
  contact_role     text not null check (char_length(btrim(contact_role)) between 2 and 60),
  contact_email    text not null check (position('@' in contact_email) > 1),
  contact_phone    text check (contact_phone is null or char_length(btrim(contact_phone)) between 6 and 20),
  listing_interest text not null check (listing_interest in ('claim', 'new')),
  -- When they are claiming a listing, the slug they think is theirs. Not
  -- verified here: it is a hint for the reviewer, never a join.
  claimed_slug     text check (claimed_slug is null or char_length(btrim(claimed_slug)) between 2 and 120),
  message          text check (message is null or char_length(message) <= 2000),
  status           public.application_status not null default 'new',
  review_note      text check (review_note is null or char_length(review_note) <= 1000),
  reviewed_by      uuid references public.profiles (id) on delete set null,
  reviewed_at      timestamptz,
  -- The listing this request became, filled in by the reviewer on approval.
  created_school_id uuid references public.schools (id) on delete set null,
  submitted_by     uuid not null references public.profiles (id) on delete cascade,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

comment on table public.institute_applications is
  'A school office asking to be listed or to claim a listing. Reviewed by an administrator; the submitter can read their own rows and nobody else''s.';
comment on column public.institute_applications.submitted_by is
  'The signed-in account that filed the request. Public sign-up creates parents only, so this is often a parent who works at the school.';
comment on column public.institute_applications.created_school_id is
  'Set on approval, once the listing exists. Approval alone creates no account and no school row.';

create index if not exists institute_applications_status_idx
  on public.institute_applications (status, created_at desc);

create index if not exists institute_applications_submitted_idx
  on public.institute_applications (submitted_by, created_at desc);

drop trigger if exists institute_applications_touch on public.institute_applications;
create trigger institute_applications_touch
  before update on public.institute_applications
  for each row execute function private.touch_updated_at();

-- -----------------------------------------------------------------------------
-- Grants — the same start-from-zero discipline as 0003
-- -----------------------------------------------------------------------------
alter table public.institute_applications enable row level security;

revoke all on public.institute_applications from anon, authenticated;

grant select on public.institute_applications to authenticated;

-- The submitter may write the facts of the request and nothing else: status,
-- the review fields and the linked school are not in this column list, so a
-- client cannot approve itself even if a policy were wrong.
grant insert (
  institute_name, city, state, website,
  contact_name, contact_role, contact_email, contact_phone,
  listing_interest, claimed_slug, message, submitted_by
) on public.institute_applications to authenticated;

-- The reviewer may write the decision and nothing else.
grant update (status, review_note, reviewed_by, reviewed_at, created_school_id)
  on public.institute_applications to authenticated;

-- No DELETE grant and no DELETE policy: a request is a record of what somebody
-- told us, and deleting it is the owner's job, not a client's.

-- -----------------------------------------------------------------------------
-- Policies
-- -----------------------------------------------------------------------------

drop policy if exists institute_applications_insert_self on public.institute_applications;
create policy institute_applications_insert_self on public.institute_applications
  for insert to authenticated
  with check (
    submitted_by = (select auth.uid())
    and status = 'new'
    and reviewed_by is null
    and reviewed_at is null
    and created_school_id is null
  );

-- You see your own requests and their status. An administrator sees all of them.
-- Nobody sees anybody else's: a school's contact details are not public.
drop policy if exists institute_applications_select_own on public.institute_applications;
create policy institute_applications_select_own on public.institute_applications
  for select to authenticated
  using (submitted_by = (select auth.uid()) or private.is_admin());

drop policy if exists institute_applications_update_admin on public.institute_applications;
create policy institute_applications_update_admin on public.institute_applications
  for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());
