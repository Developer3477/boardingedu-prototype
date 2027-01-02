import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, LogIn } from 'lucide-react'
import { AccountsNotConfigured, FormAlert } from '@/components/auth/AuthCard'
import { FormField } from '@/components/auth/FormField'
import { DashboardAlert } from '@/components/enquiry/DashboardShell'
import { PageLoading } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { getSchoolBySlug } from '@/data/schools'
import { createEnquiry, lookupSchoolId } from '@/lib/enquiries'
import { useAuth } from '@/lib/auth'
import { validateEmail } from '@/lib/authMessages'
import { formatClassRange, formatFeeRange } from '@/lib/format'
import { roleHome } from '@/lib/roleRoutes'
import { useAsyncData } from '@/lib/useAsyncData'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { useSignupState } from '@/lib/useSignupState'
import { cn } from '@/lib/utils'

const GRADES = Array.from({ length: 12 }, (_, index) => index + 1)

export function EnquiryPage() {
  const { schoolSlug = '' } = useParams()
  const school = getSchoolBySlug(schoolSlug)
  useDocumentTitle(school ? `Enquiry: ${school.name}` : 'Send an enquiry')

  const { status, session, profile } = useAuth()
  const navigate = useNavigate()
  const signupState = useSignupState()

  const schoolRecord = useAsyncData(`school-id:${schoolSlug}`, () => lookupSchoolId(schoolSlug), {
    pollMs: 0,
  })

  const [studentName, setStudentName] = useState('')
  const [grade, setGrade] = useState('')
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState(session?.user.email ?? '')
  const [phone, setPhone] = useState('')
  const [errors, setErrors] = useState<Record<string, string | null>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (status === 'disabled') return <AccountsNotConfigured />

  if (!school) {
    return (
      <div className="wrap py-16">
        <div className="mx-auto max-w-xl">
          <h1 className="display-2">No such school</h1>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
            There is no demo school with the address “{schoolSlug}”.
          </p>
          <Button asChild variant="primary" className="mt-6">
            <Link to="/schools">Browse the directory</Link>
          </Button>
        </div>
      </div>
    )
  }

  if (status === 'loading') return <PageLoading />

  const signedIn = status === 'signed-in'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return

    const gradeNumber = Number(grade)
    const nextErrors = {
      studentName: studentName.trim().length >= 2 ? null : 'Enter the child’s name, or a first name.',
      grade:
        Number.isInteger(gradeNumber) && gradeNumber >= 1 && gradeNumber <= 12
          ? null
          : 'Choose the class you are asking about.',
      message:
        message.trim().length >= 20
          ? null
          : 'Write at least a sentence or two so the school can reply usefully.',
      email: validateEmail(email),
    }
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) return

    if (!schoolRecord.data) {
      setFormError('We could not match this school in the database. Reload the page and try again.')
      return
    }

    setBusy(true)
    setFormError(null)
    try {
      const id = await createEnquiry({
        schoolId: schoolRecord.data,
        studentName: studentName.trim(),
        studentGrade: gradeNumber,
        message: message.trim(),
        contactEmail: email.trim(),
        contactPhone: phone.trim() || null,
      })
      navigate(`/app/parent/enquiries/${id}`, { replace: true })
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'The enquiry was not sent.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="wrap py-10 sm:py-14">
      <div className="mb-6">
        <Link
          to={`/schools/${school.slug}`}
          className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-navy underline decoration-sand-deep underline-offset-4 hover:decoration-forest"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to {school.name}
        </Link>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <p className="eyebrow">Enquiry</p>
          <h1 className="display-2 mt-2">Ask {school.name} about a place</h1>
          <p className="lede mt-3 max-w-2xl">
            The school office sees your name, your child’s class and what you write here. You can follow
            the reply on your dashboard.
          </p>

          <div className="mt-8 border border-sand bg-white px-5 py-6 sm:px-7">
            {!signedIn ? (
              <div>
                <span className="flex size-11 items-center justify-center rounded-sm bg-line/15 text-navy">
                  <LogIn className="size-5" aria-hidden="true" />
                </span>
                <h2 className="display-3 mt-4">Sign in to send this enquiry</h2>
                <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-muted">
                  An enquiry carries a child’s name and a parent’s contact details, so it needs an
                  account behind it — that is also what lets you see the reply and its status.{' '}
                  {signupState === 'closed'
                    ? 'This preview is browse-only: new accounts are closed, so sign in with an account you were given.'
                    : 'Creating a parent account takes a minute.'}
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Button asChild variant="primary">
                    <Link to="/signin" state={{ from: `/enquiry/${school.slug}` }}>
                      Sign in
                    </Link>
                  </Button>
                  {signupState === 'closed' ? null : (
                    <Button asChild variant="outline">
                      <Link to="/signup">Create a parent account</Link>
                    </Button>
                  )}
                </div>
              </div>
            ) : profile && profile.role !== 'parent' ? (
              <div>
                <h2 className="display-3">Only parent accounts send enquiries</h2>
                <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-muted">
                  You are signed in as {profile.role === 'school' ? 'school staff' : profile.role === 'agent' ? 'an education agent' : 'an administrator'}.
                  That is enforced by the database, not by this page: the insert policy requires the
                  parent role. Your own dashboard is the place to work with enquiries.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Button asChild variant="primary">
                    <Link to={roleHome(profile.role)}>Go to my dashboard</Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link to="/app">Account details</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {formError ? <FormAlert>{formError}</FormAlert> : null}

                <FormField
                  id="enquiry-child"
                  label="Child’s name"
                  value={studentName}
                  onChange={setStudentName}
                  error={errors.studentName ?? null}
                  hint="A first name is enough."
                  disabled={busy}
                />

                <div className="space-y-1.5">
                  <Label htmlFor="enquiry-grade">Class you are asking about</Label>
                  <select
                    id="enquiry-grade"
                    value={grade}
                    onChange={(event) => setGrade(event.target.value)}
                    aria-invalid={errors.grade ? true : undefined}
                    aria-describedby={errors.grade ? 'enquiry-grade-error' : undefined}
                    disabled={busy}
                    className={cn(
                      'h-11 w-full rounded-sm border border-sand-deep bg-white px-3 text-[0.9375rem] text-ink',
                      'focus:border-forest focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest',
                      errors.grade && 'border-red-600',
                    )}
                  >
                    <option value="">Choose a class</option>
                    {GRADES.map((value) => (
                      <option key={value} value={value}>
                        Class {value}
                      </option>
                    ))}
                  </select>
                  {errors.grade ? (
                    <p id="enquiry-grade-error" className="text-xs font-medium text-red-700">
                      {errors.grade}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="enquiry-message">Your question</Label>
                  <textarea
                    id="enquiry-message"
                    rows={5}
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    aria-invalid={errors.message ? true : undefined}
                    aria-describedby={errors.message ? 'enquiry-message-error' : 'enquiry-message-hint'}
                    disabled={busy}
                    maxLength={4000}
                    className={cn(
                      'w-full rounded-sm border border-sand-deep bg-white px-3 py-2 text-[0.9375rem] text-ink',
                      'focus:border-forest focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest',
                      errors.message && 'border-red-600',
                    )}
                    placeholder="Boarding options, fees, the admission timeline, a visit — whatever matters most."
                  />
                  {errors.message ? (
                    <p id="enquiry-message-error" className="text-xs font-medium text-red-700">
                      {errors.message}
                    </p>
                  ) : (
                    <p id="enquiry-message-hint" className="text-xs leading-relaxed text-muted">
                      Keep it to sample details, never a real child’s
                      information.
                    </p>
                  )}
                </div>

                <FormField
                  id="enquiry-email"
                  label="Email for the reply"
                  type="email"
                  value={email}
                  onChange={setEmail}
                  autoComplete="email"
                  error={errors.email ?? null}
                  disabled={busy}
                />

                <FormField
                  id="enquiry-phone"
                  label="Phone (optional)"
                  type="tel"
                  value={phone}
                  onChange={setPhone}
                  autoComplete="tel"
                  required={false}
                  disabled={busy}
                />

                <Button type="submit" variant="primary" disabled={busy} aria-busy={busy}>
                  {busy ? 'Sending…' : 'Send the enquiry'}
                </Button>

                {schoolRecord.error ? (
                  <DashboardAlert title="The database is not reachable" onRetry={schoolRecord.reload}>
                    {schoolRecord.error}
                  </DashboardAlert>
                ) : null}
              </form>
            )}
          </div>
        </div>

        <aside className="space-y-5">
          <section className="border border-sand bg-white px-5 py-5">
            <Badge variant="demo">Demo school</Badge>
            <h2 className="mt-3 font-heading text-lg font-semibold text-ink">{school.name}</h2>
            <p className="mt-1 text-sm text-muted">
              {school.city}, {school.state}
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Boarding</dt>
                <dd className="text-right font-medium text-ink">{school.boardingType}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Classes</dt>
                <dd className="text-right font-medium text-ink">
                  {formatClassRange(school.gradesFrom, school.gradesTo)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Fees</dt>
                <dd className="text-right font-medium text-ink">
                  {formatFeeRange(school.annualFeeMin, school.annualFeeMax)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Boards</dt>
                <dd className="text-right font-medium text-ink">{school.boards.join(', ')}</dd>
              </div>
            </dl>
            <p className="mt-4 border-t border-sand pt-3 text-xs leading-relaxed text-muted">
              {school.admissionNote}
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}
