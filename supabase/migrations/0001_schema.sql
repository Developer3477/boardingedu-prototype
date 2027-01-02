-- =============================================================================
-- BoardingEdu One — Phase 2 migrations, step 1 of 4
--
-- Run order (SQL Editor of your Supabase project, in this exact order):
--   1. 0001_schema.sql          <- this file: schemas, roles, tables
--   2. 0002_helpers.sql            helper functions, guards, RPCs
--   3. 0003_rls.sql                grants + row level security policies
--   4. 0004_seed_schools.sql       the 11 fictional demo schools
--
-- Every file can be re-run safely (create ... if not exists / or replace /
-- drop policy if exists), so if a later step fails you can fix and re-run just
-- that step.
--
-- Design notes
--   * `private` is an internal schema for helper functions. It is created here
--     first, before anything references it. The API exposes `public` only.
--   * Roles live in public.profiles.role. A user can never write that column
--     (see 0003) and a trigger refuses any role change made by a client (0002).
--   * Nothing in this file gives a client access. All access is granted
--     explicitly in 0003 and every table there is protected by RLS.
-- =============================================================================

-- gen_random_uuid() is built into Postgres 13+ (Supabase runs 15/17), so no
-- extension is required and no extension schema has to be on the search path.

-- -----------------------------------------------------------------------------
-- 1. Internal schema (must exist before any function or policy uses it)
-- -----------------------------------------------------------------------------
create schema if not exists private;

comment on schema private is
  'Internal helpers for BoardingEdu One. Holds functions only, no tables. '
  'Not exposed through the REST API.';

revoke all on schema private from public;
-- `authenticated` needs usage so that RLS policies can call the helpers below.
-- `anon` is granted nothing: anonymous visitors read the static dataset only.
grant usage on schema private to authenticated;

-- -----------------------------------------------------------------------------
-- 2. Enumerated roles and statuses
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace
                 where n.nspname = 'public' and t.typname = 'app_role') then
    create type public.app_role as enum ('parent', 'school', 'agent', 'admin');
  end if;

  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace
                 where n.nspname = 'public' and t.typname = 'enquiry_status') then
    create type public.enquiry_status as enum ('new', 'contacted', 'visit_scheduled', 'offer', 'closed');
  end if;

  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace
                 where n.nspname = 'public' and t.typname = 'boarding_type') then
    create type public.boarding_type as enum ('full', 'weekly', 'day_and_boarding');
  end if;

  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace
                 where n.nspname = 'public' and t.typname = 'gender_type') then
    create type public.gender_type as enum ('coed', 'girls', 'boys');
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- 3. Profiles — one row per auth user, created by a trigger on signup
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  -- 'parent' is the only role a public signup can ever get. School, agent and
  -- admin roles are set by the project owner in the SQL editor.
  role        public.app_role not null default 'parent',
  full_name   text not null default '',
  phone       text,
  city        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint profiles_full_name_length check (char_length(full_name) <= 120)
);

comment on table public.profiles is
  'One row per authenticated user. role drives every RLS decision in 0003.';

-- -----------------------------------------------------------------------------
-- 4. Schools — the 11 fictional demo schools seeded in 0004
-- -----------------------------------------------------------------------------
create table if not exists public.schools (
  id                    uuid primary key default gen_random_uuid(),
  slug                  text not null unique,
  name                  text not null,
  city                  text not null,
  state                 text not null,
  region                text not null check (region in ('North', 'South', 'East', 'West')),
  boarding_type         public.boarding_type not null,
  gender                public.gender_type not null,
  boards                text[] not null default '{}',
  grades_from           smallint not null check (grades_from between 1 and 12),
  grades_to             smallint not null check (grades_to between 1 and 12),
  -- Annual fee band in whole rupees per year.
  annual_fee_min        integer not null check (annual_fee_min >= 0),
  annual_fee_max        integer not null check (annual_fee_max >= 0),
  founded_year          smallint not null check (founded_year between 1800 and 2100),
  student_teacher_ratio text not null,
  max_class_size        smallint not null check (max_class_size between 1 and 60),
  campus_acres          numeric(6, 1) not null check (campus_acres > 0),
  scholarships          boolean not null default false,
  languages             text[] not null default '{}',
  nearest_airport       text,
  summary               text not null,
  campus_life           text,
  -- [{"title": "...", "text": "..."}]
  highlights            jsonb not null default '[]'::jsonb,
  facilities            text[] not null default '{}',
  admission_note        text,
  -- [{"label": "Applications open", "window": "September"}]
  key_dates             jsonb not null default '[]'::jsonb,
  motif                 smallint not null default 0 check (motif between 0 and 4),
  -- Part of the type in the frontend too, so no component can forget the label.
  is_demo               boolean not null default true,
  is_published          boolean not null default true,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  constraint schools_grades_order check (grades_to >= grades_from),
  constraint schools_fee_order check (annual_fee_max >= annual_fee_min),
  constraint schools_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create index if not exists schools_state_idx on public.schools (state);
create index if not exists schools_published_idx on public.schools (is_published, name);

comment on table public.schools is
  'Fictional demo schools. Every row is invented for the prototype (is_demo = true).';

-- -----------------------------------------------------------------------------
-- 5. School staff — which logged-in user may manage which school
-- -----------------------------------------------------------------------------
create table if not exists public.school_staff (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  school_id  uuid not null references public.schools (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists school_staff_school_idx on public.school_staff (school_id);

comment on table public.school_staff is
  'Maps a school-role user to the one school they work for. Assignments are made by the project owner.';

-- -----------------------------------------------------------------------------
-- 6. Agent profiles — the education-agent role, a first-class citizen
-- -----------------------------------------------------------------------------
create table if not exists public.agent_profiles (
  user_id     uuid primary key references public.profiles (id) on delete cascade,
  agency_name text not null,
  base_city   text,
  focus_states text[] not null default '{}',
  languages   text[] not null default '{}',
  -- Inactive agents keep their history but stop appearing in assignment lists.
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint agent_profiles_agency_length check (char_length(agency_name) between 1 and 120)
);

comment on table public.agent_profiles is
  'Extra fields for users with role = agent. Enquiries point at these users through enquiries.assigned_agent_id.';

-- -----------------------------------------------------------------------------
-- 7. Enquiries — a parent asking one school about one child
-- -----------------------------------------------------------------------------
create table if not exists public.enquiries (
  id                uuid primary key default gen_random_uuid(),
  school_id         uuid not null references public.schools (id) on delete cascade,
  parent_id         uuid not null references public.profiles (id) on delete cascade,
  student_name      text not null,
  student_grade     smallint not null check (student_grade between 1 and 12),
  message           text not null,
  contact_email     text not null,
  contact_phone     text,
  -- Status and assignment are only ever written by the RPCs in 0002, never by
  -- a direct table update (no UPDATE grant is issued in 0003).
  status            public.enquiry_status not null default 'new',
  assigned_agent_id uuid references public.profiles (id) on delete set null,
  assigned_at       timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint enquiries_student_name_length check (char_length(student_name) between 1 and 120),
  constraint enquiries_message_length check (char_length(message) between 1 and 4000),
  constraint enquiries_contact_email_length check (char_length(contact_email) between 3 and 200),
  -- The pointer and its timestamp move together or not at all.
  constraint enquiries_assignment_pair check ((assigned_agent_id is null) = (assigned_at is null))
);

create index if not exists enquiries_school_idx on public.enquiries (school_id, created_at desc);
create index if not exists enquiries_parent_idx on public.enquiries (parent_id, created_at desc);
create index if not exists enquiries_agent_idx on public.enquiries (assigned_agent_id, created_at desc)
  where assigned_agent_id is not null;

comment on table public.enquiries is
  'A parent enquiry for one school. Readable by the parent, the school''s staff, the assigned agent and admins.';

-- -----------------------------------------------------------------------------
-- 8. Enquiry events — the note thread plus status/assignment audit trail
-- -----------------------------------------------------------------------------
create table if not exists public.enquiry_events (
  id           uuid primary key default gen_random_uuid(),
  enquiry_id   uuid not null references public.enquiries (id) on delete cascade,
  -- 'note' is the only kind a client can write; the other kinds are written by
  -- the RPCs in 0002 so the audit trail cannot be forged (see 0002 guard).
  kind         text not null default 'note'
                 check (kind in ('created', 'note', 'status', 'assigned', 'unassigned')),
  actor_id     uuid references public.profiles (id) on delete set null,
  actor_role   public.app_role,
  note         text,
  from_status  public.enquiry_status,
  to_status    public.enquiry_status,
  assignee_id  uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  constraint enquiry_events_note_length check (note is null or char_length(note) between 1 and 2000),
  -- Every event has to carry the payload its kind promises.
  constraint enquiry_events_kind_shape check (
    (kind = 'created')
    or (kind = 'note' and note is not null)
    or (kind = 'status' and from_status is not null and to_status is not null)
    or (kind = 'assigned' and assignee_id is not null and to_status is null)
    or (kind = 'unassigned' and assignee_id is null and from_status is null)
  )
);

create index if not exists enquiry_events_enquiry_idx
  on public.enquiry_events (enquiry_id, created_at);

comment on table public.enquiry_events is
  'Thread on an enquiry. Clients may only add notes; actor, status and assignee fields are written by the RPCs in 0002.';

-- -----------------------------------------------------------------------------
-- 9. Shortlists — a parent saving schools for later
-- -----------------------------------------------------------------------------
create table if not exists public.shortlists (
  parent_id  uuid not null references public.profiles (id) on delete cascade,
  school_id  uuid not null references public.schools (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (parent_id, school_id)
);

comment on table public.shortlists is
  'Parent-owned saved schools. A parent sees and changes only their own rows.';
