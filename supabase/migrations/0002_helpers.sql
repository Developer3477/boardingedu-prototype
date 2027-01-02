-- =============================================================================
-- BoardingEdu One — Phase 2 migrations, step 2 of 4
--
-- Helper functions, safety triggers and the four RPCs the app is allowed to
-- call. Run after 0001_schema.sql.
--
-- Two things to understand before reading the code:
--
-- 1. Every access rule lives in ONE place, `private.can_view_enquiry`, so the
--    policies in 0003 and the functions here cannot drift apart.
--    Access is: the parent who wrote it, staff of that school, the agent it is
--    assigned to, and admins.
--
-- 2. The guards below look at `current_user`. A request from the browser runs
--    as `authenticated`; a statement inside one of the SECURITY DEFINER
--    functions runs as the function owner (`postgres`). That is how the
--    database tells a client's own INSERT apart from the audit row the RPC
--    writes, so a client can never fake a role, a status or an assignee.
--
-- All functions are fully schema-qualified and have `search_path = ''`.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Who am I?
-- -----------------------------------------------------------------------------
-- SECURITY DEFINER on purpose: these read public.profiles, which has an RLS
-- policy that itself calls private.is_admin(). If they ran as the caller, the
-- policy would call the helper which would call the policy — infinite
-- recursion. Running as the owner bypasses RLS and breaks the cycle.
create or replace function private.current_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role from public.profiles p where p.id = (select auth.uid());
$$;

comment on function private.current_role() is
  'Role of the signed-in user, or null when nobody is signed in.';

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.current_role() = 'admin', false);
$$;

create or replace function private.current_school_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select s.school_id
  from public.school_staff s
  where s.user_id = (select auth.uid());
$$;

comment on function private.current_school_id() is
  'The one school a school-role user works for, or null.';

-- -----------------------------------------------------------------------------
-- 2. The one access rule for an enquiry
-- -----------------------------------------------------------------------------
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
        or e.assigned_agent_id = (select auth.uid())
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

comment on function private.can_view_enquiry(uuid) is
  'Parent owner, staff of that school, the assigned agent, and admins.';

-- Staff, the assigned agent and admins may act on the enquiry (change status,
-- assign, add notes). A parent may read their own enquiry but not act on it.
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
        e.assigned_agent_id = (select auth.uid())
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

comment on function private.can_manage_enquiry(uuid) is
  'Staff of the school, the assigned agent, and admins. Parents cannot manage.';

-- -----------------------------------------------------------------------------
-- 3. Guards: what a client is not allowed to write
-- -----------------------------------------------------------------------------
-- These run as the caller (no SECURITY DEFINER) so `current_user` shows who is
-- really writing.

create or replace function private.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if new.role is distinct from old.role then
      raise exception 'You cannot change your own role.' using errcode = '42501';
    end if;
    -- A profile row belongs to one auth user for life.
    new.id := old.id;
    new.created_at := old.created_at;
  end if;
  return new;
end $$;

create or replace function private.guard_agent_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') and not private.is_admin() then
    if new.active is distinct from old.active then
      raise exception 'Only an administrator can activate or deactivate an agent.'
        using errcode = '42501';
    end if;
    new.user_id := old.user_id;
    new.created_at := old.created_at;
  end if;
  return new;
end $$;

create or replace function private.guard_event_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    -- A client may append a note and nothing else. Everything that records who
    -- did what — and any claim about status or assignment — is overwritten.
    new.kind := 'note';
    new.actor_id := (select auth.uid());
    new.actor_role := private.current_role();
    new.from_status := null;
    new.to_status := null;
    new.assignee_id := null;
    if new.note is null or char_length(btrim(new.note)) = 0 then
      raise exception 'A note cannot be empty.' using errcode = '22023';
    end if;
  end if;
  return new;
end $$;

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- -----------------------------------------------------------------------------
-- 4. Attach the triggers
-- -----------------------------------------------------------------------------
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard
  before update on public.profiles
  for each row execute function private.guard_profile_update();

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch
  before update on public.profiles
  for each row execute function private.touch_updated_at();

drop trigger if exists agent_profiles_guard on public.agent_profiles;
create trigger agent_profiles_guard
  before update on public.agent_profiles
  for each row execute function private.guard_agent_profile_update();

drop trigger if exists agent_profiles_touch on public.agent_profiles;
create trigger agent_profiles_touch
  before update on public.agent_profiles
  for each row execute function private.touch_updated_at();

drop trigger if exists schools_touch on public.schools;
create trigger schools_touch
  before update on public.schools
  for each row execute function private.touch_updated_at();

drop trigger if exists enquiries_touch on public.enquiries;
create trigger enquiries_touch
  before update on public.enquiries
  for each row execute function private.touch_updated_at();

drop trigger if exists enquiry_events_guard on public.enquiry_events;
create trigger enquiry_events_guard
  before insert on public.enquiry_events
  for each row execute function private.guard_event_insert();

-- -----------------------------------------------------------------------------
-- 5. New signup -> parent profile
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, role, full_name)
  values (
    new.id,
    -- Hard-coded, not taken from the request: a public signup is a parent.
    'parent',
    left(
      coalesce(
        nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
        split_part(coalesce(new.email, ''), '@', 1),
        ''
      ),
      120
    )
  )
  on conflict (id) do nothing;
  return new;
end $$;

comment on function public.handle_new_user() is
  'Creates a parent profile for every new auth user. Role is never taken from the signup request.';

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Users who already exist (created before this migration) still need a profile.
insert into public.profiles (id, role, full_name)
select
  u.id,
  'parent',
  left(
    coalesce(
      nullif(btrim(coalesce(u.raw_user_meta_data ->> 'full_name', '')), ''),
      split_part(coalesce(u.email, ''), '@', 1),
      ''
    ),
    120
  )
from auth.users u
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- 6. RPC: change an enquiry's status
-- -----------------------------------------------------------------------------
-- Status only ever moves forward, and only school staff / the assigned agent /
-- an admin can move it. There is no UPDATE grant on public.enquiries at all
-- (0003), so this function is the only route to that column.
create or replace function public.set_enquiry_status(
  p_enquiry_id uuid,
  p_status public.enquiry_status,
  p_note text default null
)
returns public.enquiries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old_status public.enquiry_status;
  v_old_rank integer;
  v_new_rank integer;
  v_row public.enquiries;
begin
  if (select auth.uid()) is null then
    raise exception 'You need to sign in.' using errcode = '42501';
  end if;

  if p_note is not null and char_length(btrim(p_note)) > 2000 then
    raise exception 'A note can be at most 2000 characters.' using errcode = '22001';
  end if;

  select e.status into v_old_status
  from public.enquiries e
  where e.id = p_enquiry_id
    and private.can_manage_enquiry(e.id)
  for update;

  if not found then
    raise exception 'Enquiry not found, or you do not have access to it.'
      using errcode = '42501';
  end if;

  if p_status = v_old_status then
    raise exception 'This enquiry is already marked %.', p_status using errcode = '22023';
  end if;

  -- 'closed' can be reached from anywhere; every other move is forward only.
  if p_status <> 'closed' then
    v_old_rank := case v_old_status
                    when 'new' then 0
                    when 'contacted' then 1
                    when 'visit_scheduled' then 2
                    when 'offer' then 3
                    else 4
                  end;
    v_new_rank := case p_status
                    when 'new' then 0
                    when 'contacted' then 1
                    when 'visit_scheduled' then 2
                    when 'offer' then 3
                    else 4
                  end;
    if v_new_rank <= v_old_rank then
      raise exception 'Status only moves forward. A closed enquiry cannot be reopened.'
        using errcode = '22023';
    end if;
  end if;

  update public.enquiries e
     set status = p_status
   where e.id = p_enquiry_id;

  insert into public.enquiry_events (
    enquiry_id, kind, actor_id, actor_role, note, from_status, to_status
  )
  values (
    p_enquiry_id,
    'status',
    (select auth.uid()),
    private.current_role(),
    nullif(btrim(coalesce(p_note, '')), ''),
    v_old_status,
    p_status
  );

  select * into v_row from public.enquiries e where e.id = p_enquiry_id;
  return v_row;
end $$;

comment on function public.set_enquiry_status(uuid, public.enquiry_status, text) is
  'Moves an enquiry forward through new -> contacted -> visit_scheduled -> offer, to closed. Writes an audit event.';

-- -----------------------------------------------------------------------------
-- 7. RPC: assign an enquiry to an education agent (or clear it)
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
    select p.role into v_agent_role from public.profiles p where p.id = p_agent_id;
    if v_agent_role is null then
      raise exception 'There is no user with that id.' using errcode = '23503';
    end if;
    if v_agent_role <> 'agent' then
      raise exception 'That user is not an education agent.' using errcode = '22023';
    end if;
    select ap.active into v_agent_active
    from public.agent_profiles ap
    where ap.user_id = p_agent_id;
    if v_agent_active is not true then
      raise exception 'That agent is not active.' using errcode = '22023';
    end if;
  end if;

  if v_enquiry.assigned_agent_id is not distinct from p_agent_id then
    raise exception 'This enquiry is already assigned to that agent.' using errcode = '22023';
  end if;

  -- Pointer and timestamp move together (a check constraint enforces the pair).
  update public.enquiries e
     set assigned_agent_id = p_agent_id,
         assigned_at = case when p_agent_id is null then null else now() end
   where e.id = p_enquiry_id;

  insert into public.enquiry_events (
    enquiry_id, kind, actor_id, actor_role, note, assignee_id
  )
  values (
    p_enquiry_id,
    case when p_agent_id is null then 'unassigned' else 'assigned' end,
    (select auth.uid()),
    private.current_role(),
    case when p_agent_id is null then 'Assignment cleared' else null end,
    p_agent_id
  );

  select e.* into v_enquiry from public.enquiries e where e.id = p_enquiry_id;
  return v_enquiry;
end $$;

comment on function public.assign_enquiry(uuid, uuid) is
  'Assigns (or unassigns) an enquiry to a user whose role is agent. Re-checks access, so it cannot be used to write to another school''s enquiry.';

-- -----------------------------------------------------------------------------
-- 8. RPC: list active agents, for school staff and admins
-- -----------------------------------------------------------------------------
-- agent_profiles is not readable by school staff directly (see 0003), so this
-- is the safe list they get: active agents only, no email addresses, optional
-- text search over name, agency and base city.
create or replace function public.list_active_agents(p_search text default null)
returns table (
  user_id      uuid,
  full_name    text,
  agency_name  text,
  base_city    text,
  focus_states text[],
  languages    text[]
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'You need to sign in.' using errcode = '42501';
  end if;

  if coalesce(private.current_role()::text, '') not in ('school', 'admin') then
    raise exception 'Only school staff or an administrator can list agents.'
      using errcode = '42501';
  end if;

  return query
    select ap.user_id, p.full_name, ap.agency_name, ap.base_city, ap.focus_states, ap.languages
    from public.agent_profiles ap
    join public.profiles p on p.id = ap.user_id
    where ap.active
      and (
        p_search is null
        or btrim(p_search) = ''
        or p.full_name ilike '%' || btrim(p_search) || '%'
        or ap.agency_name ilike '%' || btrim(p_search) || '%'
        or coalesce(ap.base_city, '') ilike '%' || btrim(p_search) || '%'
      )
    order by p.full_name, ap.agency_name;
end $$;

comment on function public.list_active_agents(text) is
  'Active agents only, contact details excluded. Callable by school staff and admins.';

-- -----------------------------------------------------------------------------
-- 9. RPC: one enquiry with the names a dashboard needs
-- -----------------------------------------------------------------------------
create or replace function public.get_enquiry_detail(p_enquiry_id uuid)
returns table (
  id                  uuid,
  school_id           uuid,
  school_name         text,
  parent_id           uuid,
  parent_name         text,
  parent_email        text,
  student_name        text,
  student_grade       smallint,
  message             text,
  contact_email       text,
  contact_phone       text,
  status              public.enquiry_status,
  assigned_agent_id   uuid,
  assigned_agent_name text,
  assigned_at         timestamptz,
  created_at          timestamptz,
  updated_at          timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    e.id,
    e.school_id,
    s.name,
    e.parent_id,
    coalesce(p.full_name, ''),
    u.email::text,
    e.student_name,
    e.student_grade,
    e.message,
    e.contact_email,
    e.contact_phone,
    e.status,
    e.assigned_agent_id,
    a.full_name,
    e.assigned_at,
    e.created_at,
    e.updated_at
  from public.enquiries e
  join public.schools s on s.id = e.school_id
  left join public.profiles p on p.id = e.parent_id
  left join auth.users u on u.id = e.parent_id
  left join public.profiles a on a.id = e.assigned_agent_id
  where e.id = p_enquiry_id
    and private.can_view_enquiry(e.id);
$$;

comment on function public.get_enquiry_detail(uuid) is
  'Reads one enquiry the caller is allowed to see, with school, parent and agent names. Empty result means no access.';

-- -----------------------------------------------------------------------------
-- 10. Function grants
-- -----------------------------------------------------------------------------
-- Nothing here is callable anonymously. The private helpers are executable by
-- signed-in users only because the RLS policies in 0003 call them; the four
-- RPCs above are the app's API surface.
revoke all on function private.current_role() from public, anon;
revoke all on function private.is_admin() from public, anon;
revoke all on function private.current_school_id() from public, anon;
revoke all on function private.can_view_enquiry(uuid) from public, anon;
revoke all on function private.can_manage_enquiry(uuid) from public, anon;
grant execute on function private.current_role() to authenticated;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.current_school_id() to authenticated;
grant execute on function private.can_view_enquiry(uuid) to authenticated;
grant execute on function private.can_manage_enquiry(uuid) to authenticated;

-- The trigger functions are never called directly.
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function private.guard_profile_update() from public, anon, authenticated;
revoke all on function private.guard_agent_profile_update() from public, anon, authenticated;
revoke all on function private.guard_event_insert() from public, anon, authenticated;
revoke all on function private.touch_updated_at() from public, anon, authenticated;

revoke all on function public.set_enquiry_status(uuid, public.enquiry_status, text) from public, anon;
revoke all on function public.assign_enquiry(uuid, uuid) from public, anon;
revoke all on function public.list_active_agents(text) from public, anon;
revoke all on function public.get_enquiry_detail(uuid) from public, anon;

grant execute on function public.set_enquiry_status(uuid, public.enquiry_status, text) to authenticated;
grant execute on function public.assign_enquiry(uuid, uuid) to authenticated;
grant execute on function public.list_active_agents(text) to authenticated;
grant execute on function public.get_enquiry_detail(uuid) to authenticated;
