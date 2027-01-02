-- =============================================================================
-- BoardingEdu One — Phase 3 migrations, step 6 of 6
--
-- Two read models for the dashboards. Run after 0005_agent_lifecycle.sql.
--
-- Why functions instead of plain table reads: a dashboard needs the school's
-- name, the parent's name and the assigned agent's name in one query. PostgREST
-- can embed related rows, but embedding `profiles` leaks whatever the policy
-- allows for that row rather than what the enquiry needs, and the parent's name
-- is hidden from school staff by design. These functions return exactly the
-- columns each dashboard uses, and they filter through the same
-- private.can_view_enquiry() the policies use — so no dashboard can ever show a
-- row its caller is not allowed to read.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. The list every dashboard reads
-- -----------------------------------------------------------------------------
create or replace function public.list_enquiries(
  p_status public.enquiry_status default null,
  p_school_id uuid default null,
  p_search text default null
)
returns table (
  id                 uuid,
  school_id          uuid,
  school_name        text,
  school_slug        text,
  student_name       text,
  student_grade      smallint,
  status             public.enquiry_status,
  assigned_agent_id  uuid,
  assigned_agent_name text,
  parent_name        text,
  contact_email      text,
  created_at         timestamptz,
  updated_at         timestamptz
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
    s.slug,
    e.student_name,
    e.student_grade,
    e.status,
    e.assigned_agent_id,
    a.full_name,
    coalesce(p.full_name, ''),
    e.contact_email,
    e.created_at,
    e.updated_at
  from public.enquiries e
  join public.schools s on s.id = e.school_id
  left join public.profiles p on p.id = e.parent_id
  left join public.profiles a on a.id = e.assigned_agent_id
  where private.can_view_enquiry(e.id)
    and (p_status is null or e.status = p_status)
    and (p_school_id is null or e.school_id = p_school_id)
    and (
      p_search is null
      or btrim(p_search) = ''
      or e.student_name ilike '%' || btrim(p_search) || '%'
      or s.name ilike '%' || btrim(p_search) || '%'
    )
  -- Most recently touched first: a lead board is a work queue, not an archive.
  order by e.updated_at desc;
$$;

comment on function public.list_enquiries(public.enquiry_status, uuid, text) is
  'Enquiries the caller may see (parent owner, that school''s staff, assigned active agent, admin), most recently updated first.';

-- -----------------------------------------------------------------------------
-- 2. Counts for the board header
-- -----------------------------------------------------------------------------
create or replace function public.enquiry_status_counts()
returns table (status public.enquiry_status, total bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select e.status, count(*)
  from public.enquiries e
  where private.can_view_enquiry(e.id)
  group by e.status;
$$;

comment on function public.enquiry_status_counts() is
  'One row per status the caller can see, for the dashboard summary.';

-- -----------------------------------------------------------------------------
-- 3. Grants
-- -----------------------------------------------------------------------------
revoke all on function public.list_enquiries(public.enquiry_status, uuid, text) from public, anon;
revoke all on function public.enquiry_status_counts() from public, anon;
grant execute on function public.list_enquiries(public.enquiry_status, uuid, text) to authenticated;
grant execute on function public.enquiry_status_counts() to authenticated;
