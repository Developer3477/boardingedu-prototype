-- =============================================================================
-- BoardingEdu One — Phase 2 migrations, step 5 of 5
--
-- Run after 0004_seed_schools.sql.
--
-- Three changes:
--   1. Deleting an agent account no longer fails, and leaves an honest trail.
--   2. A deactivated agent loses access to the leads assigned to them.
--   3. A parent can follow the status history of their own enquiry, but never
--      sees the school's internal notes.
--
-- Each change is written so the file can be re-run.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1a. The assignment pair: one rule, enforced by a trigger instead of a CHECK
-- -----------------------------------------------------------------------------
-- The old CHECK (assigned_agent_id is null) = (assigned_at is null) made an
-- agent deletion impossible: the foreign key sets assigned_agent_id to null and
-- the timestamp was left behind, so the row violated the CHECK and the whole
-- delete rolled back. A BEFORE trigger keeps the two columns in step for every
-- write path, including the one the foreign key performs.
alter table public.enquiries drop constraint if exists enquiries_assignment_pair;

alter table public.enquiries drop constraint if exists enquiries_assignment_at_needs_agent;
alter table public.enquiries add constraint enquiries_assignment_at_needs_agent
  check (assigned_agent_id is not null or assigned_at is null);

create or replace function private.sync_assignment_pair()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.assigned_agent_id is null then
    new.assigned_at := null;
  elsif new.assigned_at is null
        or (tg_op = 'UPDATE' and new.assigned_agent_id is distinct from old.assigned_agent_id) then
    -- A new agent on this enquiry gets a fresh timestamp.
    new.assigned_at := now();
  end if;
  return new;
end $$;

drop trigger if exists enquiries_sync_assignment on public.enquiries;
create trigger enquiries_sync_assignment
  before insert or update on public.enquiries
  for each row execute function private.sync_assignment_pair();

-- -----------------------------------------------------------------------------
-- 1b. The related enquiry_events constraint
-- -----------------------------------------------------------------------------
-- enquiry_events_kind_shape required an 'assigned' event to carry an
-- assignee_id. Deleting the agent nulls that column through its own foreign
-- key, which broke the constraint and — again — the delete. Historical events
-- keep their place in the thread; what the agent was called is written into the
-- note at assignment time (see 1d), so the record stays readable.
alter table public.enquiry_events drop constraint if exists enquiry_events_kind_shape;
alter table public.enquiry_events add constraint enquiry_events_kind_shape check (
  (kind = 'created')
  or (kind = 'note' and note is not null)
  or (kind = 'status' and from_status is not null and to_status is not null)
  -- assignee_id may be null here once the agent's account is deleted.
  or (kind = 'assigned')
  or (kind = 'unassigned' and from_status is null)
);

-- -----------------------------------------------------------------------------
-- 1c. Deleting an agent: clear their leads first, and say so in the thread
-- -----------------------------------------------------------------------------
-- Runs before the profile row goes, while it is still possible to read the
-- agent's name. SECURITY DEFINER because it must write to tables the deleting
-- role has no policies for; the trigger itself only ever runs from the SQL
-- editor or the dashboard, never from the API (there is no DELETE policy on
-- profiles at all).
create or replace function private.on_profile_deleted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_enquiry record;
  v_name text := coalesce(nullif(btrim(old.full_name), ''), 'An agent account');
begin
  if old.role = 'agent' then
    for v_enquiry in
      select e.id from public.enquiries e where e.assigned_agent_id = old.id
    loop
      insert into public.enquiry_events (enquiry_id, kind, note)
      values (
        v_enquiry.id,
        'unassigned',
        v_name || '''s agent account was deleted. The enquiry is unassigned and needs a new agent.'
      );

      -- The pair trigger (1a) clears assigned_at with the pointer.
      update public.enquiries set assigned_agent_id = null where id = v_enquiry.id;
    end loop;
  end if;
  return old;
end $$;

comment on function private.on_profile_deleted() is
  'Unassigns an agent''s enquiries and records why, so deleting the account neither fails nor loses the trail.';

drop trigger if exists profiles_before_delete on public.profiles;
create trigger profiles_before_delete
  before delete on public.profiles
  for each row execute function private.on_profile_deleted();

-- -----------------------------------------------------------------------------
-- 1d. Assignment writes the agent's name into the event
-- -----------------------------------------------------------------------------
create or replace function public.assign_enquiry(p_enquiry_id uuid, p_agent_id uuid)
returns public.enquiries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_enquiry public.enquiries;
  v_agent_role public.app_role;
  v_agent_active boolean;
  v_agent_name text;
  v_agent_agency text;
begin
  if (select auth.uid()) is null then
    raise exception 'You need to sign in.' using errcode = '42501';
  end if;

  -- Only admins and the school that owns the enquiry may assign it. An agent
  -- cannot assign work to themselves or to anyone else.
  if coalesce(private.current_role()::text, '') not in ('school', 'admin') then
    raise exception 'Only school staff or an administrator can assign an enquiry.'
      using errcode = '42501';
  end if;

  select e.* into v_enquiry
  from public.enquiries e
  where e.id = p_enquiry_id
    and private.can_manage_enquiry(e.id)
  for update;

  if not found then
    raise exception 'Enquiry not found, or you do not have access to it.'
      using errcode = '42501';
  end if;

  if private.current_role()::text = 'school'
     and v_enquiry.school_id is distinct from private.current_school_id() then
    raise exception 'That enquiry belongs to another school.' using errcode = '42501';
  end if;

  if p_agent_id is not null then
    select p.role, p.full_name into v_agent_role, v_agent_name
    from public.profiles p
    where p.id = p_agent_id;

    if v_agent_role is null then
      raise exception 'There is no user with that id.' using errcode = '23503';
    end if;
    if v_agent_role <> 'agent' then
      raise exception 'That user is not an education agent.' using errcode = '22023';
    end if;

    select ap.active, ap.agency_name into v_agent_active, v_agent_agency
    from public.agent_profiles ap
    where ap.user_id = p_agent_id;

    if v_agent_active is not true then
      raise exception 'That agent is not active.' using errcode = '22023';
    end if;
  end if;

  if v_enquiry.assigned_agent_id is not distinct from p_agent_id then
    raise exception 'This enquiry is already assigned to that agent.' using errcode = '22023';
  end if;

  -- The trigger from 1a sets assigned_at; this statement owns the pointer only.
  update public.enquiries e
     set assigned_agent_id = p_agent_id
   where e.id = p_enquiry_id;

  insert into public.enquiry_events (
    enquiry_id, kind, actor_id, actor_role, note, assignee_id
  )
  values (
    p_enquiry_id,
    case when p_agent_id is null then 'unassigned' else 'assigned' end,
    (select auth.uid()),
    private.current_role(),
    case
      when p_agent_id is null then 'Assignment cleared'
      -- The name is copied here so the thread still reads correctly if the
      -- agent's account is deleted later and assignee_id goes null.
      else 'Assigned to ' || coalesce(nullif(btrim(v_agent_name), ''), 'an agent')
           || coalesce(' (' || nullif(btrim(v_agent_agency), '') || ')', '')
    end,
    p_agent_id
  );

  select e.* into v_enquiry from public.enquiries e where e.id = p_enquiry_id;
  return v_enquiry;
end $$;

-- -----------------------------------------------------------------------------
-- 2. A deactivated agent loses access to leads
-- -----------------------------------------------------------------------------
create or replace function private.is_active_agent()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.agent_profiles ap
    where ap.user_id = (select auth.uid())
      and ap.active
  );
$$;

comment on function private.is_active_agent() is
  'True when the signed-in user has an agent profile that is still active.';

create or replace function private.can_view_enquiry(p_enquiry_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.enquiries e
    where e.id = p_enquiry_id
      and (
        e.parent_id = (select auth.uid())
        -- An assigned agent keeps access only while their profile is active.
        or (e.assigned_agent_id = (select auth.uid()) and private.is_active_agent())
        or private.is_admin()
        or exists (
          select 1
          from public.school_staff s
          where s.school_id = e.school_id
            and s.user_id = (select auth.uid())
        )
      )
  );
$$;

create or replace function private.can_manage_enquiry(p_enquiry_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.enquiries e
    where e.id = p_enquiry_id
      and (
        (e.assigned_agent_id = (select auth.uid()) and private.is_active_agent())
        or private.is_admin()
        or exists (
          select 1
          from public.school_staff s
          where s.school_id = e.school_id
            and s.user_id = (select auth.uid())
        )
      )
  );
$$;

-- The same rule in the policy, which has to be inline: see 0003.
drop policy if exists enquiries_select on public.enquiries;
create policy enquiries_select on public.enquiries
  for select to authenticated
  using (
    parent_id = (select auth.uid())
    or (assigned_agent_id = (select auth.uid()) and private.is_active_agent())
    or private.is_admin()
    or exists (
      select 1
      from public.school_staff s
      where s.school_id = enquiries.school_id
        and s.user_id = (select auth.uid())
    )
  );

-- -----------------------------------------------------------------------------
-- 3. A parent follows the status of their own enquiry, never the notes
-- -----------------------------------------------------------------------------
-- The staff policy above is unchanged: staff, the assigned agent and admins see
-- the whole thread. Policies are additive, so this one adds exactly one thing —
-- the parent's own enquiry, and only the events that are not notes.
drop policy if exists enquiry_events_select_parent on public.enquiry_events;
create policy enquiry_events_select_parent on public.enquiry_events
  for select to authenticated
  using (
    kind <> 'note'
    and exists (
      select 1
      from public.enquiries e
      where e.id = enquiry_events.enquiry_id
        and e.parent_id = (select auth.uid())
    )
  );

-- -----------------------------------------------------------------------------
-- 4. Grants for the new helper
-- -----------------------------------------------------------------------------
revoke all on function private.is_active_agent() from public, anon;
grant execute on function private.is_active_agent() to authenticated;
revoke all on function private.sync_assignment_pair() from public, anon, authenticated;
revoke all on function private.on_profile_deleted() from public, anon, authenticated;
