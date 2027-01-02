-- =============================================================================
-- BoardingEdu One — Phase 2 migrations, step 3 of 4
--
-- Grants and Row Level Security. Run after 0002_helpers.sql.
--
-- How the two layers work together:
--   * GRANT says which columns a role may touch at all.
--   * RLS says which ROWS it may touch.
-- Both have to allow an action, so `enquiries.status` has no UPDATE grant at
-- all: the only way to move it is public.set_enquiry_status() from 0002.
--
-- Role summary
--   anon           reads published schools. Nothing else.
--   parent         own profile, own enquiries, own shortlist, own notes' thread.
--   school         own profile, their school's enquiries, notes, agent list.
--   agent          own profile + agent profile, enquiries assigned to them.
--   admin          everything, including school edits and agent creation.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Row Level Security on every table in public
-- -----------------------------------------------------------------------------
alter table public.profiles       enable row level security;
alter table public.schools        enable row level security;
alter table public.school_staff   enable row level security;
alter table public.agent_profiles enable row level security;
alter table public.enquiries      enable row level security;
alter table public.enquiry_events enable row level security;
alter table public.shortlists     enable row level security;

-- -----------------------------------------------------------------------------
-- 2. Grants — start from zero, then hand out the minimum
-- -----------------------------------------------------------------------------
-- Supabase grants ALL on new tables in public to anon and authenticated by
-- default. Undo that here and be explicit, so a forgotten grant fails loudly
-- instead of quietly allowing a write.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon;
grant usage on schema public to anon, authenticated;

-- Public reading of the demo school list.
grant select on public.schools to anon;

grant select on public.profiles       to authenticated;
grant select on public.schools        to authenticated;
grant select on public.school_staff   to authenticated;
grant select on public.agent_profiles to authenticated;
grant select on public.enquiries      to authenticated;
grant select on public.enquiry_events to authenticated;
grant select on public.shortlists     to authenticated;

-- A signed-in user may edit only these three columns of their own profile.
-- `role` is deliberately absent, so "become an admin" is impossible even
-- before the trigger in 0002 gets a say. School, agent and admin roles are set
-- by the project owner in the SQL editor.
grant update (full_name, phone, city) on public.profiles to authenticated;

-- Admin school edits.
grant insert, update, delete on public.schools to authenticated;

-- Admin agent creation and upkeep.
grant insert, update, delete on public.agent_profiles to authenticated;

-- Admin school-staff assignments.
grant insert, delete on public.school_staff to authenticated;

-- Parents create enquiries; they can never write status or assignment.
grant insert (
  parent_id, school_id, student_name, student_grade, message, contact_email, contact_phone
) on public.enquiries to authenticated;

-- Notes only. Kind, actor, status and assignee are filled in by the database.
grant insert (enquiry_id, note) on public.enquiry_events to authenticated;

grant insert, delete on public.shortlists to authenticated;

grant usage on all sequences in schema public to authenticated;

-- -----------------------------------------------------------------------------
-- 3. Policies
-- -----------------------------------------------------------------------------

-- profiles: you see and edit your own row; admins see everyone.
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or private.is_admin());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or private.is_admin())
  with check (id = (select auth.uid()) or private.is_admin());

-- No INSERT policy: profiles are created by the auth trigger only.
-- No DELETE policy: deleting an auth user cascades from auth.users.

-- schools: the demo list is public; only admins may change a school.
drop policy if exists schools_select_public on public.schools;
create policy schools_select_public on public.schools
  for select to anon
  using (is_published);

drop policy if exists schools_select_signed_in on public.schools;
create policy schools_select_signed_in on public.schools
  for select to authenticated
  using (is_published or private.is_admin());

drop policy if exists schools_admin_insert on public.schools;
create policy schools_admin_insert on public.schools
  for insert to authenticated
  with check (private.is_admin());

drop policy if exists schools_admin_update on public.schools;
create policy schools_admin_update on public.schools
  for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists schools_admin_delete on public.schools;
create policy schools_admin_delete on public.schools
  for delete to authenticated
  using (private.is_admin());

-- school_staff: a staff member can see their own assignment; admins manage it.
drop policy if exists school_staff_select on public.school_staff;
create policy school_staff_select on public.school_staff
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_admin());

drop policy if exists school_staff_admin_insert on public.school_staff;
create policy school_staff_admin_insert on public.school_staff
  for insert to authenticated
  with check (private.is_admin());

drop policy if exists school_staff_admin_delete on public.school_staff;
create policy school_staff_admin_delete on public.school_staff
  for delete to authenticated
  using (private.is_admin());

-- agent_profiles: an agent sees and edits their own details; admins manage all.
-- School staff do NOT read this table directly — they use list_active_agents()
-- from 0002, which returns active agents without contact details.
drop policy if exists agent_profiles_select on public.agent_profiles;
create policy agent_profiles_select on public.agent_profiles
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_admin());

drop policy if exists agent_profiles_admin_insert on public.agent_profiles;
create policy agent_profiles_admin_insert on public.agent_profiles
  for insert to authenticated
  with check (private.is_admin());

drop policy if exists agent_profiles_update on public.agent_profiles;
create policy agent_profiles_update on public.agent_profiles
  for update to authenticated
  using (user_id = (select auth.uid()) or private.is_admin())
  with check (user_id = (select auth.uid()) or private.is_admin());

drop policy if exists agent_profiles_admin_delete on public.agent_profiles;
create policy agent_profiles_admin_delete on public.agent_profiles
  for delete to authenticated
  using (private.is_admin());

-- enquiries: one rule for reading, one for creating.
--
-- The rule is written out inline instead of calling private.can_view_enquiry(),
-- and that is deliberate. Postgres applies this SELECT policy to the rows an
-- INSERT returns, and inside the same command a function that queries
-- public.enquiries cannot see the row being inserted — so a parent's
-- `insert ... returning id` would be rejected. Written inline it only looks at
-- the new row's own columns, which works.
--
-- private.can_view_enquiry() is the same rule for the RPCs that read an
-- existing row; scripts/verify-migrations.mjs checks that the two agree.
drop policy if exists enquiries_select on public.enquiries;
create policy enquiries_select on public.enquiries
  for select to authenticated
  using (
    parent_id = (select auth.uid())
    or assigned_agent_id = (select auth.uid())
    or private.is_admin()
    or exists (
      select 1
      from public.school_staff s
      where s.school_id = enquiries.school_id
        and s.user_id = (select auth.uid())
    )
  );

drop policy if exists enquiries_insert_parent on public.enquiries;
create policy enquiries_insert_parent on public.enquiries
  for insert to authenticated
  with check (
    parent_id = (select auth.uid())
    and private.current_role() = 'parent'
  );

-- No UPDATE and no DELETE policy, and no grants either: status and assignment
-- go through the RPCs, and an enquiry is closed rather than deleted.

-- enquiry_events: only the people who manage the enquiry may read or add.
-- A parent can read their enquiry but not the school's internal thread.
drop policy if exists enquiry_events_select on public.enquiry_events;
create policy enquiry_events_select on public.enquiry_events
  for select to authenticated
  using (private.can_manage_enquiry(enquiry_id));

drop policy if exists enquiry_events_insert on public.enquiry_events;
create policy enquiry_events_insert on public.enquiry_events
  for insert to authenticated
  with check (private.can_manage_enquiry(enquiry_id));

-- No UPDATE or DELETE: the thread is append-only for everyone.

-- shortlists: a parent's own saved schools.
drop policy if exists shortlists_select on public.shortlists;
create policy shortlists_select on public.shortlists
  for select to authenticated
  using (parent_id = (select auth.uid()) or private.is_admin());

drop policy if exists shortlists_insert on public.shortlists;
create policy shortlists_insert on public.shortlists
  for insert to authenticated
  with check (parent_id = (select auth.uid()) or private.is_admin());

drop policy if exists shortlists_delete on public.shortlists;
create policy shortlists_delete on public.shortlists
  for delete to authenticated
  using (parent_id = (select auth.uid()) or private.is_admin());
