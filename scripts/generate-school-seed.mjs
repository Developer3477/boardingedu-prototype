// Generates supabase/migrations/0004_seed_schools.sql from src/data/schools.ts,
// so the database seed and the frontend demo dataset can never drift apart.
//
//   node scripts/generate-school-seed.mjs
//
// The TypeScript module is transpiled with rolldown's transform (the bundler
// that ships with Vite 8; TypeScript 7 no longer exposes a compiler API and
// esbuild is not installed) and imported from a temporary .mjs file next to it.
import { writeFileSync, readFileSync, unlinkSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'
import { transformSync } from 'rolldown/experimental'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sourceFile = path.join(root, 'src/data/schools.ts')
const tempFile = path.join(root, 'src/data/__schools.generated.mjs')
const outFile = path.join(root, 'supabase/migrations/0004_seed_schools.sql')

const source = readFileSync(sourceFile, 'utf8')
const { code, errors } = transformSync(sourceFile, source, { lang: 'ts' })
if (errors && errors.length) {
  throw new Error(`Could not transpile ${sourceFile}: ${JSON.stringify(errors)}`)
}

writeFileSync(tempFile, code)
let schools
try {
  ;({ SCHOOLS: schools } = await import(pathToFileURL(tempFile).href))
} finally {
  unlinkSync(tempFile)
}

if (!Array.isArray(schools) || schools.length < 8 || schools.length > 12) {
  throw new Error(`Expected 8 to 12 demo schools, found ${schools?.length}`)
}

const q = (value) => (value === null || value === undefined ? 'null' : `'${String(value).replace(/'/g, "''")}'`)
const textArray = (values) =>
  values && values.length ? `array[${values.map(q).join(', ')}]::text[]` : `'{}'::text[]`
const jsonb = (value) => (value && value.length ? `$json$${JSON.stringify(value)}$json$::jsonb` : `'[]'::jsonb`)

const BOARDING = {
  'Full boarding': 'full',
  'Weekly boarding': 'weekly',
  'Day & boarding': 'day_and_boarding',
}
const GENDER = {
  'Co-educational': 'coed',
  "Girls' school": 'girls',
  "Boys' school": 'boys',
}

const columns = [
  'slug',
  'name',
  'city',
  'state',
  'region',
  'boarding_type',
  'gender',
  'boards',
  'grades_from',
  'grades_to',
  'annual_fee_min',
  'annual_fee_max',
  'founded_year',
  'student_teacher_ratio',
  'max_class_size',
  'campus_acres',
  'scholarships',
  'languages',
  'nearest_airport',
  'summary',
  'campus_life',
  'highlights',
  'facilities',
  'admission_note',
  'key_dates',
  'motif',
]

function values(school) {
  const boarding = BOARDING[school.boardingType]
  const gender = GENDER[school.gender]
  if (!boarding) throw new Error(`Unknown boarding type: ${school.boardingType}`)
  if (!gender) throw new Error(`Unknown gender: ${school.gender}`)
  if (school.isDemo !== true) throw new Error(`${school.slug} is missing isDemo: true`)

  return [
    q(school.slug),
    q(school.name),
    q(school.city),
    q(school.state),
    q(school.region),
    q(boarding),
    q(gender),
    textArray(school.boards),
    String(school.gradesFrom),
    String(school.gradesTo),
    String(school.annualFeeMin),
    String(school.annualFeeMax),
    String(school.foundedYear),
    q(school.studentTeacherRatio),
    String(school.maxClassSize),
    school.campusAcres.toFixed(1),
    String(Boolean(school.scholarships)),
    textArray(school.languages),
    q(school.nearestAirport),
    q(school.summary),
    q(school.campusLife),
    jsonb(school.highlights),
    textArray(school.facilities),
    q(school.admissionNote),
    jsonb(school.keyDates),
    String(school.motif),
  ]
}

const updateColumns = columns.filter((c) => c !== 'slug')

const statements = schools.map(
  (school) => `insert into public.schools (
  ${columns.join(',\n  ')}
) values (
  ${values(school).join(',\n  ')}
)
on conflict (slug) do update set
${updateColumns.map((c) => `  ${c} = excluded.${c}`).join(',\n')},
  is_demo = true,
  updated_at = now();`,
)

const header = `-- =============================================================================
-- BoardingEdu One — Phase 2 migrations, step 4 of 4
--
-- GENERATED FILE — do not edit by hand.
-- Source: src/data/schools.ts
-- Regenerate: node scripts/generate-school-seed.mjs
--
-- ${schools.length} fictional schools. Every row is invented for this prototype and
-- every row carries is_demo = true. Run after 0003_rls.sql.
--
-- Re-running this file updates the rows back to the dataset in the repository.
-- =============================================================================

`

writeFileSync(outFile, header + statements.join('\n\n') + '\n')
console.log(`Wrote ${schools.length} schools to ${path.relative(root, outFile)}`)
