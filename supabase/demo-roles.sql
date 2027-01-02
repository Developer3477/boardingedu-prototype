-- =============================================================================
-- BoardingEdu One — give the four demo accounts their roles
--
-- Run this AFTER the four migrations in supabase/migrations/, and AFTER you
-- have created the four users in Authentication -> Users -> Add user
-- (with "Auto Confirm User" on). No password appears in this file: the
-- dashboard holds them, not the repository.
--
-- 1. Edit the four email addresses (and the school slug) below.
-- 2. SQL Editor -> New query -> paste this whole file -> Run.
-- 3. The final SELECT tells you which role each account ended up with.
--
-- Safe to re-run. It only touches these four accounts.
-- =============================================================================

do $$
declare
  v_parent_email text := 'demo.parent@example.com';
  v_school_email text := 'demo.school@example.com';
  v_agent_email  text := 'demo.agent@example.com';
  v_admin_email  text := 'demo.admin@example.com';

  -- Any slug from 0004_seed_schools.sql. The demo school account manages this one.
  v_school_slug  text := 'kaveri-valley-international-school';

  v_parent_id uuid;
  v_school_user_id uuid;
  v_agent_user_id  uuid;
  v_admin_user_id  uuid;
  v_school_id uuid;
begin
  -- Find the accounts. Profiles are created automatically when a user signs up
  -- or is added in the dashboard.
  select u.id into v_parent_id
  from auth.users u where lower(u.email) = lower(v_parent_email);

  select u.id into v_school_user_id
  from auth.users u where lower(u.email) = lower(v_school_email);

  select u.id into v_agent_user_id
  from auth.users u where lower(u.email) = lower(v_agent_email);

  select u.id into v_admin_user_id
  from auth.users u where lower(u.email) = lower(v_admin_email);

  if v_parent_id is null then
    raise exception 'No user with the email %. Create it in Authentication -> Users -> Add user first.', v_parent_email;
  end if;
  if v_school_user_id is null then
    raise exception 'No user with the email %. Create it in Authentication -> Users -> Add user first.', v_school_email;
  end if;
  if v_agent_user_id is null then
    raise exception 'No user with the email %. Create it in Authentication -> Users -> Add user first.', v_agent_email;
  end if;
  if v_admin_user_id is null then
    raise exception 'No user with the email %. Create it in Authentication -> Users -> Add user first.', v_admin_email;
  end if;

  select s.id into v_school_id from public.schools s where s.slug = v_school_slug;
  if v_school_id is null then
    raise exception 'No school with the slug %. Run 0004_seed_schools.sql, or pick a slug from it.', v_school_slug;
  end if;

  -- Roles. A parent is the default and needs no change.
  insert into public.profiles (id, role)
  values (v_parent_id, 'parent')
  on conflict (id) do update set role = 'parent';

  update public.profiles set role = 'school' where id = v_school_user_id;
  update public.profiles set role = 'agent'  where id = v_agent_user_id;
  update public.profiles set role = 'admin'  where id = v_admin_user_id;

  -- Fill in a display name if the account has none.
  update public.profiles
     set full_name = 'Demo Parent'
   where id = v_parent_id and btrim(full_name) = '';
  update public.profiles
     set full_name = 'Demo School Office'
   where id = v_school_user_id and btrim(full_name) = '';
  update public.profiles
     set full_name = 'Demo Agent'
   where id = v_agent_user_id and btrim(full_name) = '';
  update public.profiles
     set full_name = 'Demo Admin'
   where id = v_admin_user_id and btrim(full_name) = '';

  -- The school account manages exactly one school.
  insert into public.school_staff (user_id, school_id)
  values (v_school_user_id, v_school_id)
  on conflict (user_id) do update set school_id = excluded.school_id;

  -- The agent account gets an agency profile so it can appear in the agent list
  -- that school staff see (public.list_active_agents()).
  insert into public.agent_profiles (user_id, agency_name, base_city, focus_states, languages)
  values (
    v_agent_user_id,
    'Demo Admissions Desk',
    'Pune',
    array['Maharashtra', 'Karnataka', 'Tamil Nadu'],
    array['English', 'Hindi', 'Marathi']
  )
  on conflict (user_id) do update
    set agency_name = excluded.agency_name,
        base_city   = excluded.base_city,
        focus_states = excluded.focus_states,
        languages   = excluded.languages,
        active      = true;

  raise notice 'Roles set: parent=%, school=%, agent=%, admin=%.',
    v_parent_email, v_school_email, v_agent_email, v_admin_email;
end $$;

-- What you should see: one row per account, with the role and (for the school
-- account) the school it manages.
select
  u.email,
  p.role::text as role,
  coalesce(s.name, '') as manages_school,
  coalesce(ap.agency_name, '') as agency,
  coalesce(ap.active::text, '') as agent_active
from auth.users u
join public.profiles p on p.id = u.id
left join public.school_staff ss on ss.user_id = u.id
left join public.schools s on s.id = ss.school_id
left join public.agent_profiles ap on ap.user_id = u.id
where lower(u.email) in (
  lower('demo.parent@example.com'),
  lower('demo.school@example.com'),
  lower('demo.agent@example.com'),
  lower('demo.admin@example.com')
)
order by p.role::text, u.email;
