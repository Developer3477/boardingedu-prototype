// Runs the migration files in order against a real (WASM) Postgres and checks
// the access rules with several different signed-in users.
//
// It is NOT part of `npm test` (it takes a few seconds and needs a WASM build
// of Postgres), but it IS part of CI, and PGlite is a declared devDependency,
// so a plain `npm ci` is enough:
//
//   npm run verify:migrations
//
// What it proves: the SQL parses and runs in order on Postgres 17, and the RLS
// policies and RPCs behave as the README says. It is not a substitute for
// running the migrations on the real Supabase project once.
import { PGlite } from '@electric-sql/pglite'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import assert from 'node:assert/strict'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const migrationsDir = path.join(root, 'supabase/migrations')

// The bare minimum of a Supabase database that the migrations touch: the two
// request roles, an auth schema, an auth.users table and auth.uid().
const BOOTSTRAP = `
  create role anon nologin noinherit;
  create role authenticated nologin noinherit;

  create schema if not exists auth;

  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb default '{}'::jsonb
  );

  create or replace function auth.uid() returns uuid
  language sql stable
  as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
`

const db = new PGlite()
const results = []

async function step(name, fn) {
  try {
    await fn()
    results.push({ name, ok: true })
    console.log(`  ok    ${name}`)
  } catch (error) {
    results.push({ name, ok: false, error })
    console.log(`  FAIL  ${name}\n        ${error.message}`)
  }
}

/** Reject with the Postgres error when the statement should fail. */
async function expectError(sql, matcher) {
  try {
    await db.query(sql)
  } catch (error) {
    if (matcher && !matcher.test(error.message)) {
      throw new Error(`wrong error: ${error.message}`)
    }
    return error.message
  }
  throw new Error(`expected an error, but this was allowed: ${sql}`)
}

async function count(sql) {
  const { rows } = await db.query(sql)
  return rows.length
}

// ---------------------------------------------------------------------------
// Run the migrations in order, as the owner, exactly like the SQL Editor does.
// ---------------------------------------------------------------------------
console.log('\n1. migrations')
await db.exec(BOOTSTRAP)

const files = readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()
assert.deepEqual(files, [
  '0001_schema.sql',
  '0002_helpers.sql',
  '0003_rls.sql',
  '0004_seed_schools.sql',
  '0005_agent_lifecycle.sql',
  '0006_enquiry_queries.sql',
  '0007_institute_registration.sql',
])

for (const file of files) {
  await step(`run ${file}`, async () => {
    await db.exec(readFileSync(path.join(migrationsDir, file), 'utf8'))
  })
}

// Re-running must not explode (the README says each file is re-runnable).
for (const file of files) {
  await step(`re-run ${file}`, async () => {
    await db.exec(readFileSync(path.join(migrationsDir, file), 'utf8'))
  })
}

await step('seed holds 11 demo schools', async () => {
  const rows = await count('select 1 from public.schools')
  assert.equal(rows, 11)
})

// ---------------------------------------------------------------------------
// Users: two parents, two schools (each with one staff member), one agent, one admin.
// ---------------------------------------------------------------------------
console.log('\n2. accounts')

const ids = {
  parentA: '11111111-1111-4111-8111-111111111111',
  parentB: '22222222-2222-4222-8222-222222222222',
  staffX: '33333333-3333-4333-8333-333333333333',
  staffY: '44444444-4444-4444-8444-444444444444',
  agentG: '55555555-5555-4555-8555-555555555555',
  adminD: '66666666-6666-4666-8666-666666666666',
}

await step('insert users (profile trigger fires)', async () => {
  for (const [key, id] of Object.entries(ids)) {
    await db.query(
      `insert into auth.users (id, email, raw_user_meta_data)
       values ($1, $2, jsonb_build_object('full_name', $3::text))`,
      [id, `${key}@example.test`, `Demo ${key}`],
    )
  }
})

await step('signup creates parent profiles and never an admin', async () => {
  const { rows } = await db.query('select role::text, count(*)::int as n from public.profiles group by 1')
  assert.deepEqual(rows, [{ role: 'parent', n: 6 }])
})

async function asOwner(sql, params) {
  await db.exec('reset role')
  return db.query(sql, params)
}

await step('owner promotes staff, agent and admin roles', async () => {
  await asOwner(`update public.profiles set role = 'school' where id in ($1, $2)`, [
    ids.staffX,
    ids.staffY,
  ])
  await asOwner(`update public.profiles set role = 'agent' where id = $1`, [ids.agentG])
  await asOwner(`update public.profiles set role = 'admin' where id = $1`, [ids.adminD])
  await asOwner(`
    insert into public.agent_profiles (user_id, agency_name, base_city, focus_states, languages)
    values ($1, 'Demo Admissions Desk', 'Pune', array['Maharashtra'], array['English', 'Hindi'])
  `, [ids.agentG])
})

const schoolX = (await db.query(`select id from public.schools where slug = 'kaveri-valley-international-school'`)).rows[0].id
const schoolY = (await db.query(`select id from public.schools where slug = 'ratanbagh-girls-school'`)).rows[0].id

await step('owner maps staff to their schools', async () => {
  await asOwner(`insert into public.school_staff (user_id, school_id) values ($1, $2), ($3, $4)`, [
    ids.staffX,
    schoolX,
    ids.staffY,
    schoolY,
  ])
})

/** Run everything inside `fn` as the given signed-in user. */
async function as(userId, fn) {
  await db.exec(
    `reset role; select set_config('request.jwt.claim.sub', '${userId}', false); set role authenticated;`,
  )
  try {
    return await fn()
  } finally {
    await db.exec('reset role')
  }
}

async function asAnon(fn) {
  await db.exec(
    `reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;`,
  )
  try {
    return await fn()
  } finally {
    await db.exec('reset role')
  }
}

// ---------------------------------------------------------------------------
// 3. Public site still reads schools; nobody anonymous touches anything else.
// ---------------------------------------------------------------------------
console.log('\n3. anonymous visitor')

await step('anon reads the 11 published schools', async () => {
  const n = await asAnon(() => count('select 1 from public.schools'))
  assert.equal(n, 11)
})

await step('anon cannot read enquiries', async () => {
  await asAnon(() => expectError('select 1 from public.enquiries', /permission denied/i))
})

await step('anon cannot read profiles', async () => {
  await asAnon(() => expectError('select 1 from public.profiles', /permission denied/i))
})

// ---------------------------------------------------------------------------
// 4. Parent A creates an enquiry, parent B cannot see it.
// ---------------------------------------------------------------------------
console.log('\n4. parent A and parent B')

let enquiryId
await step('parent A creates an enquiry', async () => {
  enquiryId = await as(ids.parentA, async () => {
    const { rows } = await db.query(
      `insert into public.enquiries
         (school_id, parent_id, student_name, student_grade, message, contact_email, contact_phone)
       values ($1, $2, 'Aarav', 7, 'Please tell me about boarding in Class 7.', 'a@example.test', '+91 90000 00000')
       returning id`,
      [schoolX, ids.parentA],
    )
    return rows[0].id
  })
  assert.ok(enquiryId)
})

await step('parent A reads their own enquiry', async () => {
  const n = await as(ids.parentA, () => count(`select 1 from public.enquiries where id = '${enquiryId}'`))
  assert.equal(n, 1)
})

await step('parent B cannot read or find it', async () => {
  const n = await as(ids.parentB, () => count(`select 1 from public.enquiries`))
  assert.equal(n, 0)
})

await step('parent A cannot file an enquiry in parent B\'s name', async () => {
  await as(ids.parentA, () =>
    expectError(
      `insert into public.enquiries (school_id, parent_id, student_name, student_grade, message, contact_email)
       values ('${schoolX}', '${ids.parentB}', 'X', 6, 'x', 'x@example.test')`,
      /row-level security/i,
    ),
  )
})

await step('parent A cannot change the status of their own enquiry', async () => {
  await as(ids.parentA, () =>
    expectError(`update public.enquiries set status = 'offer' where id = '${enquiryId}'`, /permission denied/i),
  )
})

await step('parent A cannot assign an agent to their enquiry', async () => {
  await as(ids.parentA, () =>
    expectError(`select public.assign_enquiry('${enquiryId}', '${ids.agentG}')`, /Only school staff/i),
  )
})

await step('parent A cannot promote themselves to admin', async () => {
  await as(ids.parentA, () =>
    expectError(`update public.profiles set role = 'admin' where id = '${ids.parentA}'`, /permission denied/i),
  )
})

await step('parent A can edit their own name', async () => {
  await as(ids.parentA, async () => {
    await db.query(`update public.profiles set full_name = 'Parent A' where id = '${ids.parentA}'`)
  })
})

await step('parent A cannot edit parent B\'s profile', async () => {
  await as(ids.parentA, async () => {
    const { rows } = await db.query(
      `update public.profiles set full_name = 'hacked' where id = '${ids.parentB}' returning id`,
    )
    assert.equal(rows.length, 0)
  })
})

await step('parent A cannot read the school\'s internal thread', async () => {
  const n = await as(ids.parentA, () =>
    count(`select 1 from public.enquiry_events where enquiry_id = '${enquiryId}'`),
  )
  assert.equal(n, 0)
})

await step('parent A cannot add an internal note', async () => {
  await as(ids.parentA, () =>
    expectError(
      `insert into public.enquiry_events (enquiry_id, note) values ('${enquiryId}', 'let me in')`,
      /row-level security/i,
    ),
  )
})

// ---------------------------------------------------------------------------
// 5. School staff see only their own school.
// ---------------------------------------------------------------------------
console.log('\n5. school staff')

await step('staff of school X sees the enquiry, staff of school Y does not', async () => {
  const x = await as(ids.staffX, () => count('select 1 from public.enquiries'))
  const y = await as(ids.staffY, () => count('select 1 from public.enquiries'))
  assert.equal(x, 1)
  assert.equal(y, 0)
})

await step('staff of school Y cannot open the detail of another school\'s enquiry', async () => {
  const { rows } = await as(ids.staffY, () =>
    db.query(`select * from public.get_enquiry_detail('${enquiryId}')`),
  )
  assert.equal(rows.length, 0)
})

await step('staff of school X gets the detail with the school name', async () => {
  const { rows } = await as(ids.staffX, () =>
    db.query(`select school_name, student_name, status::text from public.get_enquiry_detail('${enquiryId}')`),
  )
  assert.equal(rows.length, 1)
  assert.equal(rows[0].school_name, 'Kaveri Valley International School')
  assert.equal(rows[0].status, 'new')
})

await step('staff of school Y cannot rename school X', async () => {
  await as(ids.staffY, async () => {
    const { rows } = await db.query(
      `update public.schools set name = 'Taken over' where id = '${schoolX}' returning 1`,
    )
    assert.equal(rows.length, 0)
  })
})

await step('the policy and the helper agree on who can read an enquiry', async () => {
  for (const [label, uid] of Object.entries({
    parentA: ids.parentA,
    parentB: ids.parentB,
    staffX: ids.staffX,
    staffY: ids.staffY,
    agent: ids.agentG,
    admin: ids.adminD,
  })) {
    const policy = await as(uid, () => count('select 1 from public.enquiries'))
    const helper = await as(uid, () =>
      count('select 1 from public.enquiries where private.can_view_enquiry(id)'),
    )
    assert.equal(policy, helper, `policy and helper disagree for ${label}`)
  }
})

await step('staff of school X can list active agents', async () => {
  const { rows } = await as(ids.staffX, () => db.query('select * from public.list_active_agents()'))
  assert.equal(rows.length, 1)
  assert.equal(rows[0].agency_name, 'Demo Admissions Desk')
  assert.ok(!('email' in rows[0]), 'the agent list must not carry email addresses')
})

await step('staff cannot read agent_profiles directly', async () => {
  const n = await as(ids.staffX, () => count('select 1 from public.agent_profiles'))
  assert.equal(n, 0)
})

await step('a parent cannot list agents', async () => {
  await as(ids.parentA, () =>
    expectError('select * from public.list_active_agents()', /Only school staff/i),
  )
})

// ---------------------------------------------------------------------------
// 6. Assignment, then the agent's view.
// ---------------------------------------------------------------------------
console.log('\n6. education agent')

await step('agent cannot see the enquiry before assignment', async () => {
  const n = await as(ids.agentG, () => count('select 1 from public.enquiries'))
  assert.equal(n, 0)
})

await step('agent cannot assign an enquiry to themselves', async () => {
  await as(ids.agentG, () =>
    expectError(`select public.assign_enquiry('${enquiryId}', '${ids.agentG}')`, /Only school staff/i),
  )
})

await step('school X assigns the enquiry to the agent', async () => {
  const { rows } = await as(ids.staffX, () =>
    db.query(`select (public.assign_enquiry('${enquiryId}', '${ids.agentG}')).assigned_agent_id as agent`),
  )
  assert.equal(rows[0].agent, ids.agentG)
})

await step('agent now sees exactly that enquiry', async () => {
  const n = await as(ids.agentG, () => count('select 1 from public.enquiries'))
  assert.equal(n, 1)
})

await step('staff of school Y still sees nothing', async () => {
  const n = await as(ids.staffY, () => count('select 1 from public.enquiries'))
  assert.equal(n, 0)
})

await step('agent moves the status forward', async () => {
  const { rows } = await as(ids.agentG, () =>
    db.query(`select (public.set_enquiry_status('${enquiryId}', 'contacted', 'Called the family.')).status::text as status`),
  )
  assert.equal(rows[0].status, 'contacted')
})

await step('agent cannot move the status backwards', async () => {
  await as(ids.agentG, () =>
    expectError(`select public.set_enquiry_status('${enquiryId}', 'new', null)`, /only moves forward|Status only/i),
  )
})

await step('agent cannot update the row directly', async () => {
  await as(ids.agentG, () =>
    expectError(`update public.enquiries set status = 'offer' where id = '${enquiryId}'`, /permission denied/i),
  )
})

await step('agent reads the thread, including the status events', async () => {
  const { rows } = await as(ids.agentG, () =>
    db.query(`select kind, actor_role::text, from_status::text, to_status::text
              from public.enquiry_events where enquiry_id = '${enquiryId}' order by created_at`),
  )
  assert.deepEqual(
    rows.map((r) => [r.kind, r.actor_role, r.from_status, r.to_status]),
    [
      ['assigned', 'school', null, null],
      ['status', 'agent', 'new', 'contacted'],
    ],
  )
})

await step('agent adds a plain note', async () => {
  await as(ids.agentG, () =>
    db.query(`insert into public.enquiry_events (enquiry_id, note) values ('${enquiryId}', 'Sent the fee sheet.')`),
  )
})

await step('a forged event is stored as an honest note', async () => {
  await as(ids.agentG, () =>
    db.query(`insert into public.enquiry_events (enquiry_id, note) values ('${enquiryId}', 'Trying to look like an admin')`),
  )
  // Even the columns a client cannot grant itself are overwritten by the guard.
  const { rows } = await asOwner(
    `select kind, actor_role::text, to_status::text, assignee_id, actor_id
     from public.enquiry_events where note = 'Trying to look like an admin'`,
  )
  assert.equal(rows.length, 1)
  assert.equal(rows[0].kind, 'note')
  assert.equal(rows[0].actor_role, 'agent')
  assert.equal(rows[0].to_status, null)
  assert.equal(rows[0].assignee_id, null)
  assert.equal(rows[0].actor_id, ids.agentG)
})

await step('agent cannot deactivate themselves', async () => {
  await as(ids.agentG, () =>
    expectError(
      `update public.agent_profiles set active = false where user_id = '${ids.agentG}'`,
      /administrator/i,
    ),
  )
})

await step('an inactive agent cannot be assigned', async () => {
  await asOwner(`update public.agent_profiles set active = false where user_id = $1`, [ids.agentG])
  await as(ids.staffX, () =>
    expectError(`select public.assign_enquiry('${enquiryId}', '${ids.agentG}')`, /not active/i),
  )
  await asOwner(`update public.agent_profiles set active = true where user_id = $1`, [ids.agentG])
})

// ---------------------------------------------------------------------------
// 7. Admin: the grants the corrections asked for.
// ---------------------------------------------------------------------------
console.log('\n7. admin')

await step('admin edits a school', async () => {
  await as(ids.adminD, () =>
    db.query(`update public.schools set summary = summary where id = '${schoolX}'`),
  )
})

await step('admin creates a second agent', async () => {
  await asOwner(`insert into auth.users (id, email) values ($1, 'agent2@example.test')`, [
    '77777777-7777-4777-8777-777777777777',
  ])
  await asOwner(`update public.profiles set role = 'agent' where id = $1`, [
    '77777777-7777-4777-8777-777777777777',
  ])
  await as(ids.adminD, () =>
    db.query(
      `insert into public.agent_profiles (user_id, agency_name, base_city)
       values ('77777777-7777-4777-8777-777777777777', 'Second Desk', 'Indore')`,
    ),
  )
  const { rows } = await as(ids.adminD, () => db.query('select * from public.list_active_agents()'))
  assert.equal(rows.length, 2)
})

await step('admin sees every enquiry', async () => {
  const n = await as(ids.adminD, () => count('select 1 from public.enquiries'))
  assert.equal(n, 1)
})

await step('admin cannot change a role through the API either', async () => {
  await as(ids.adminD, () =>
    expectError(`update public.profiles set role = 'admin' where id = '${ids.parentB}'`, /permission denied/i),
  )
})

// ---------------------------------------------------------------------------
console.log('\n8. shortlists')
await step('a parent keeps their own shortlist, another parent cannot see it', async () => {
  await as(ids.parentA, () =>
    db.query(`insert into public.shortlists (parent_id, school_id) values ('${ids.parentA}', '${schoolY}')`),
  )
  const mine = await as(ids.parentA, () => count('select 1 from public.shortlists'))
  const theirs = await as(ids.parentB, () => count('select 1 from public.shortlists'))
  assert.equal(mine, 1)
  assert.equal(theirs, 0)
})

await step('a parent cannot delete another parent\'s shortlist row', async () => {
  await as(ids.parentB, async () => {
    const { rows } = await db.query(
      `delete from public.shortlists where parent_id = '${ids.parentA}' returning 1`,
    )
    assert.equal(rows.length, 0)
  })
})

// ---------------------------------------------------------------------------
// 9. The demo-account script, with the test addresses substituted in.
// ---------------------------------------------------------------------------
console.log('\n9. demo-roles.sql')

await step('demo-roles.sql runs and sets one of each role', async () => {
  const demo = readFileSync(path.join(root, 'supabase/demo-roles.sql'), 'utf8')
    .replaceAll('demo.parent@example.com', 'parentA@example.test')
    .replaceAll('demo.school@example.com', 'staffY@example.test')
    .replaceAll('demo.agent@example.com', 'agentG@example.test')
    .replaceAll('demo.admin@example.com', 'adminD@example.test')
    .replaceAll("'kaveri-valley-international-school'", "'ratanbagh-girls-school'")
  await db.exec(demo)

  const { rows } = await db.query(`
    select u.email, p.role::text as role, coalesce(s.slug, '') as school
    from auth.users u
    join public.profiles p on p.id = u.id
    left join public.school_staff ss on ss.user_id = u.id
    left join public.schools s on s.id = ss.school_id
    where u.email in ('parentA@example.test', 'staffY@example.test', 'agentG@example.test')
    order by role
  `)
  assert.deepEqual(rows.map((r) => r.role), ['agent', 'parent', 'school'])
  assert.equal(rows[1].school, '')
  assert.equal(rows[2].school, 'ratanbagh-girls-school')
})

await step('the demo admin can read every enquiry after the script', async () => {
  const n = await as(ids.adminD, () => count('select 1 from public.enquiries'))
  assert.equal(n, 1)
})


// ---------------------------------------------------------------------------
// 10. 0005: agent lifecycle and the parent's view of the history
// ---------------------------------------------------------------------------
console.log('\n10. agent lifecycle (0005)')

await step('a parent sees the status history of their own enquiry', async () => {
  const { rows } = await as(ids.parentA, () =>
    db.query(`select kind, to_status::text from public.enquiry_events
              where enquiry_id = '${enquiryId}' order by created_at`),
  )
  // 0005: status/assignment events only, never a staff note.
  assert.deepEqual(
    rows.map((r) => r.kind),
    ['assigned', 'status'],
  )
})

await step('a parent never sees staff notes', async () => {
  const { rows } = await asOwner(
    `select count(*)::int as n from public.enquiry_events where kind = 'note'`,
  )
  assert.equal(rows[0].n, 2, 'the thread should hold two notes by now')
  const n = await as(ids.parentA, () => count("select 1 from public.enquiry_events where kind = 'note'"))
  assert.equal(n, 0)
})

await step('another parent sees no history at all', async () => {
  const n = await as(ids.parentB, () => count('select 1 from public.enquiry_events'))
  assert.equal(n, 0)
})

await step('staff still see the whole thread, notes included', async () => {
  const n = await as(ids.staffX, () => count(`select 1 from public.enquiry_events where kind = 'note'`))
  assert.equal(n, 2)
})

await step('a deactivated agent loses the lead', async () => {
  await asOwner(`update public.agent_profiles set active = false where user_id = $1`, [ids.agentG])
  const visible = await as(ids.agentG, () => count('select 1 from public.enquiries'))
  assert.equal(visible, 0)
  const thread = await as(ids.agentG, () => count('select 1 from public.enquiry_events'))
  assert.equal(thread, 0)
  await as(ids.agentG, () =>
    expectError(`select public.set_enquiry_status('${enquiryId}', 'visit_scheduled', null)`, /not found|access/i),
  )
})

await step('reactivating the agent restores access', async () => {
  await asOwner(`update public.agent_profiles set active = true where user_id = $1`, [ids.agentG])
  const visible = await as(ids.agentG, () => count('select 1 from public.enquiries'))
  assert.equal(visible, 1)
})

await step('the assignment event carries the agent\'s name', async () => {
  const { rows } = await asOwner(
    `select note from public.enquiry_events where enquiry_id = '${enquiryId}' and kind = 'assigned'`,
  )
  assert.match(rows[0].note, /Demo agentG \(Demo Admissions Desk\)/)
})

await step('deleting the agent account succeeds and leaves an honest trail', async () => {
  // The real path: the dashboard/SQL editor deletes the auth user, which
  // cascades to profiles and agent_profiles.
  await db.query(`delete from auth.users where id = $1`, [ids.agentG])

  const { rows: enquiry } = await asOwner(
    `select assigned_agent_id, assigned_at from public.enquiries where id = '${enquiryId}'`,
  )
  assert.equal(enquiry[0].assigned_agent_id, null)
  assert.equal(enquiry[0].assigned_at, null, 'assigned_at must not survive the agent')

  const { rows: events } = await asOwner(
    `select kind, note, assignee_id from public.enquiry_events
     where enquiry_id = '${enquiryId}' order by created_at`,
  )
  const kinds = events.map((e) => e.kind)
  assert.deepEqual(kinds, ['assigned', 'status', 'note', 'note', 'unassigned'])
  // The historical assignment keeps its place; only the pointer is gone.
  assert.equal(events[0].assignee_id, null)
  assert.match(events[0].note, /Assigned to Demo agentG/)
  assert.match(events[4].note, /agent account was deleted/)
})

await step('the remaining data still satisfies every constraint', async () => {
  const { rows } = await asOwner(`
    select count(*) filter (where assigned_agent_id is null and assigned_at is not null)::int as bad_pair,
           count(*)::int as total
    from public.enquiries
  `)
  assert.equal(rows[0].bad_pair, 0)
  assert.ok(rows[0].total >= 1)
})

await step('staff can reassign the lead to a live agent', async () => {
  // agentG is gone; the admin creates and assigns the second desk.
  const secondAgent = '77777777-7777-4777-8777-777777777777'
  await as(ids.adminD, () =>
    db.query(`select public.assign_enquiry('${enquiryId}', '${secondAgent}')`),
  )
  const { rows } = await asOwner(
    `select assigned_agent_id, assigned_at from public.enquiries where id = '${enquiryId}'`,
  )
  assert.equal(rows[0].assigned_agent_id, secondAgent)
  assert.ok(rows[0].assigned_at instanceof Date)
})


// ---------------------------------------------------------------------------
// 11. 0006: the dashboard read models
// ---------------------------------------------------------------------------
console.log('\n11. dashboard queries (0006)')

const SECOND_AGENT = '77777777-7777-4777-8777-777777777777'

await step('the parent sees only their own enquiry in the list', async () => {
  const mine = await as(ids.parentA, () => count('select * from public.list_enquiries()'))
  const theirs = await as(ids.parentB, () => count('select * from public.list_enquiries()'))
  assert.equal(mine, 1)
  assert.equal(theirs, 0)
})

await step('staff of school X see it, staff of school Y do not', async () => {
  const x = await as(ids.staffX, () => count('select * from public.list_enquiries()'))
  const y = await as(ids.staffY, () => count('select * from public.list_enquiries()'))
  assert.equal(x, 1)
  assert.equal(y, 0)
})

await step('the assigned agent and the admin see it', async () => {
  const agent = await as(SECOND_AGENT, () => count('select * from public.list_enquiries()'))
  const admin = await as(ids.adminD, () => count('select * from public.list_enquiries()'))
  assert.equal(agent, 1)
  assert.equal(admin, 1)
})

await step('a deactivated agent sees nothing in the list', async () => {
  await asOwner(`update public.agent_profiles set active = false where user_id = $1`, [SECOND_AGENT])
  const n = await as(SECOND_AGENT, () => count('select * from public.list_enquiries()'))
  assert.equal(n, 0)
  await asOwner(`update public.agent_profiles set active = true where user_id = $1`, [SECOND_AGENT])
})

await step('the list carries the names a board needs, and no more', async () => {
  const { rows } = await as(ids.staffX, () =>
    db.query('select * from public.list_enquiries()'),
  )
  assert.equal(rows.length, 1)
  assert.equal(rows[0].student_name, 'Aarav')
  assert.equal(rows[0].school_slug, 'kaveri-valley-international-school')
  assert.equal(rows[0].status, 'contacted')
  assert.ok(rows[0].assigned_agent_name, 'the board shows the agent name')
  assert.ok(rows[0].parent_name, 'the board shows the parent name')
})

await step('the list filters by status and by search', async () => {
  const contacted = await as(ids.staffX, () =>
    count(`select * from public.list_enquiries(p_status => 'contacted'::public.enquiry_status)`),
  )
  const fresh = await as(ids.staffX, () =>
    count(`select * from public.list_enquiries(p_status => 'new'::public.enquiry_status)`),
  )
  const hit = await as(ids.staffX, () => count(`select * from public.list_enquiries(p_search => 'aarav')`))
  const miss = await as(ids.staffX, () => count(`select * from public.list_enquiries(p_search => 'zzz')`))
  assert.equal(contacted, 1)
  assert.equal(fresh, 0)
  assert.equal(hit, 1)
  assert.equal(miss, 0)
})

await step('a filter cannot be used to read another school\'s rows', async () => {
  const n = await as(ids.staffY, () =>
    count(`select * from public.list_enquiries(p_school_id => '${schoolX}')`),
  )
  assert.equal(n, 0)
})

await step('counts match what each role can see', async () => {
  const staffX = await as(ids.staffX, () => db.query('select * from public.enquiry_status_counts()'))
  const staffY = await as(ids.staffY, () => db.query('select * from public.enquiry_status_counts()'))
  const parentB = await as(ids.parentB, () => db.query('select * from public.enquiry_status_counts()'))
  assert.deepEqual(
    staffX.rows.map((row) => [row.status, Number(row.total)]),
    [['contacted', 1]],
  )
  assert.equal(staffY.rows.length, 0)
  assert.equal(parentB.rows.length, 0)
})

await step('anonymous visitors cannot call the dashboard queries', async () => {
  await asAnon(() => expectError('select * from public.list_enquiries()', /permission denied/i))
  await asAnon(() => expectError('select * from public.enquiry_status_counts()', /permission denied/i))
})


// ---------------------------------------------------------------------------
// 12. Institute registration: a signed-in account files a reviewed request.
// ---------------------------------------------------------------------------
console.log('\n12. institute registration (0007)')

/**
 * A request from one school office. Everything here is what a school states
 * about itself; nothing is inferred and no school row is created.
 */
function applicationSql(userId, { email = 'office@sahyadri.example', name = 'Sahyadri Public School', interest = 'new', slug = 'null', website = 'null' } = {}) {
  return `insert into public.institute_applications
      (institute_name, city, state, website, contact_name, contact_role, contact_email, contact_phone, listing_interest, claimed_slug, message, submitted_by)
    values ('${name}', 'Pune', 'Maharashtra', ${website}, 'Demo Contact', 'Principal', '${email}',
            '020 2555 0100', '${interest}', ${slug}, 'Please list our school.', '${userId}')
    returning id`
}

let applicationA
await step('a signed-in account files a request, and it starts as new', async () => {
  const { rows } = await as(ids.parentA, () => db.query(applicationSql(ids.parentA)))
  applicationA = rows[0].id
  assert.ok(applicationA, 'the insert should return an id')
  const seen = await as(ids.parentA, () => db.query(`select status::text from public.institute_applications`))
  assert.deepEqual(seen.rows, [{ status: 'new' }])
})

await step('a request cannot be filed in somebody else\'s name', async () => {
  await as(ids.parentA, () =>
    expectError(applicationSql(ids.parentB), /row-level security/i),
  )
})

// RLS filters an UPDATE rather than rejecting it, so the honest assertion is
// that nothing changed — and that the columns a submitter must not write are
// refused outright by the column grants.
await step('a submitter cannot approve their own request', async () => {
  const touched = await as(ids.parentA, () =>
    db.query(
      `update public.institute_applications set status = 'approved' where id = '${applicationA}' returning id`,
    ),
  )
  assert.equal(touched.rows.length, 0)
  const own = await as(ids.parentA, () => db.query('select status::text from public.institute_applications'))
  assert.deepEqual(own.rows, [{ status: 'new' }])
})

await step('a submitter cannot edit the facts after filing', async () => {
  await as(ids.parentA, () =>
    expectError(
      `update public.institute_applications set message = 'changed my mind' where id = '${applicationA}'`,
      /permission denied/i,
    ),
  )
})

await step('a submitter cannot insert a request that is already approved', async () => {
  await as(ids.parentA, () =>
    expectError(
      `insert into public.institute_applications
         (institute_name, city, state, contact_name, contact_role, contact_email, listing_interest, submitted_by, status)
       values ('Kaveri Valley International School', 'Pune', 'Maharashtra', 'Demo Contact', 'Principal',
               'office@kaveri.example', 'claim', '${ids.parentA}', 'approved')`,
      /permission denied/i,
    ),
  )
})

let applicationB
await step('a second submitter claims an existing listing', async () => {
  const { rows } = await as(ids.parentB, () =>
    db.query(
      applicationSql(ids.parentB, {
        email: 'office@kaveri.example',
        name: 'Kaveri Valley International School',
        interest: 'claim',
        slug: `'kaveri-valley-international-school'`,
        website: `'https://kaveri.example'`,
      }),
    ),
  )
  applicationB = rows[0].id
  assert.ok(applicationB)
})

await step('each submitter reads their own request and nobody else\'s', async () => {
  const forA = await as(ids.parentA, () => db.query('select id from public.institute_applications'))
  const forB = await as(ids.parentB, () => db.query('select id from public.institute_applications'))
  assert.deepEqual(forA.rows.map((row) => row.id), [applicationA])
  assert.deepEqual(forB.rows.map((row) => row.id), [applicationB])
})

await step('the administrator reads every request', async () => {
  const all = await as(ids.adminD, () => db.query('select id from public.institute_applications'))
  assert.equal(all.rows.length, 2)
})

await step('other signed-in roles cannot move a request on', async () => {
  const touched = await as(ids.staffX, () =>
    db.query(
      `update public.institute_applications set status = 'approved' where id = '${applicationA}' returning id`,
    ),
  )
  assert.equal(touched.rows.length, 0)
  const still = await as(ids.adminD, () =>
    db.query(`select status::text from public.institute_applications where id = '${applicationA}'`),
  )
  assert.deepEqual(still.rows, [{ status: 'new' }])
})

await step('the administrator records a decision, and the school can read it', async () => {
  await as(ids.adminD, () =>
    db.query(
      `update public.institute_applications
          set status = 'approved',
              review_note = 'We will set the listing up by hand and email you how to sign in.',
              reviewed_by = $1,
              reviewed_at = now()
        where id = $2`,
      [ids.adminD, applicationA],
    ),
  )
  const decided = await as(ids.parentA, () =>
    db.query(`select status::text, review_note, reviewed_by from public.institute_applications`),
  )
  assert.deepEqual(decided.rows, [
    {
      status: 'approved',
      review_note: 'We will set the listing up by hand and email you how to sign in.',
      reviewed_by: ids.adminD,
    },
  ])
})

await step('approval still created no school row and no account', async () => {
  const schools = await asOwner('select count(*)::int as n from public.schools')
  const profiles = await asOwner('select count(*)::int as n from public.profiles')
  assert.equal(schools.rows[0].n, 11)
  assert.equal(profiles.rows[0].n, 6)
})

await step('nobody can delete a request, not even the administrator', async () => {
  await as(ids.parentA, () =>
    expectError(`delete from public.institute_applications where id = '${applicationA}'`, /permission denied/i),
  )
  await as(ids.adminD, () =>
    expectError(`delete from public.institute_applications where id = '${applicationA}'`, /permission denied/i),
  )
})

await step('anonymous visitors cannot read or file a request', async () => {
  await asAnon(() => expectError('select 1 from public.institute_applications', /permission denied/i))
  await asAnon(() =>
    expectError(applicationSql(ids.parentA), /permission denied|row-level security/i),
  )
})

await step('a non-http website is refused by the check constraint', async () => {
  await as(ids.parentB, () =>
    expectError(applicationSql(ids.parentB, { website: `'javascript:alert(1)'` }), /check|constraint/i),
  )
})

// ---------------------------------------------------------------------------
const failed = results.filter((r) => !r.ok)
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`)
if (failed.length) {
  console.log('\nFailures:')
  for (const f of failed) console.log(` - ${f.name}: ${f.error.message}`)
  process.exitCode = 1
} else {
  console.log('Every access rule held.')
}
await db.close()
