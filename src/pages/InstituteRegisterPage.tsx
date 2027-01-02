import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Building2, CheckCircle2, Clock3, Mail, ShieldCheck } from 'lucide-react'
import { AccountsNotConfigured, FormAlert } from '@/components/auth/AuthCard'
import { FormField } from '@/components/auth/FormField'
import { Skeleton } from '@/components/enquiry/Skeleton'
import { EmptyState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useAuth } from '@/lib/auth'
import {
  CONTACT_ROLES,
  EMPTY_DRAFT,
  LISTING_INTERESTS,
  MAX_MESSAGE_LENGTH,
  STATUS_META,
  fetchInstituteApplications,
  hasErrors,
  submitInstituteApplication,
  validateInstituteApplication,
  type InstituteApplication,
  type InstituteApplicationDraft,
} from '@/lib/instituteApplications'
import { formatDateTime } from '@/lib/dates'
import { useAsyncData } from '@/lib/useAsyncData'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { cn } from '@/lib/utils'

/**
 * Institute registration, for a school office.
 *
 * Signed-in only, because the request records who sent it and a school's contact
 * details are not public. The database decides what a session may see and write;
 * this page is the form in front of it.
 */
export function InstituteRegisterPage() {
  useDocumentTitle('Register your institute')
  const { status } = useAuth()

  if (status === 'disabled') return <AccountsNotConfigured />
  if (status === 'loading') return <PageBusy />
  if (status === 'signed-out') return <SignedOut />

  return <RegisterForm />
}

function PageBusy() {
  return (
    <div className="wrap py-12">
      <Skeleton rows={3} />
    </div>
  )
}

/** Signed out: say why an account is needed, and how to get one today. */
function SignedOut() {
  const location = useLocation()

  return (
    <div className="wrap py-12 sm:py-16">
      <div className="mx-auto w-full max-w-lg">
        <p className="eyebrow">For schools</p>
        <h1 className="display-2 mt-3">Register your institute</h1>
        <p className="lede mt-3">
          A registration carries an office’s contact details, so it needs an account behind it — that
          is also what lets you follow the request and see the decision.
        </p>

        <div className="mt-8 border border-sand bg-white px-6 py-7 sm:px-8">
          <span className="flex size-11 items-center justify-center rounded-sm bg-line/15 text-navy">
            <Building2 className="size-5" aria-hidden="true" />
          </span>
          <h2 className="display-3 mt-4">Sign in first</h2>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
            Any signed-in account can send this — a principal who already has a parent account is
            fine. New public accounts are closed on this preview, so use the account your institute
            was given; if you have none, email the address in the footer and we will make one.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild variant="primary">
              <Link to="/signin" state={{ from: location.pathname }}>
                Sign in
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/schools">Browse the listings</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function RegisterForm() {
  const { session } = useAuth()
  // The signed-in address is the obvious default; the person can change it.
  const [draft, setDraft] = useState<InstituteApplicationDraft>(() => ({
    ...EMPTY_DRAFT,
    contactEmail: session?.user.email ?? '',
  }))
  const [errors, setErrors] = useState<Record<string, string | null>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [sent, setSent] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const successRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (sent) successRef.current?.focus()
  }, [sent])

  const update = (field: keyof InstituteApplicationDraft) => (value: string) =>
    setDraft((current) => ({ ...current, [field]: value }))

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return

    const nextErrors = validateInstituteApplication(draft)
    setErrors(nextErrors)
    setFormError(null)
    if (hasErrors(nextErrors)) {
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      return
    }

    setBusy(true)
    try {
      const id = await submitInstituteApplication(draft)
      setSent(id)
      setDraft({ ...EMPTY_DRAFT, contactEmail: session?.user.email ?? '', contactRole: draft.contactRole })
      setRefreshKey((value) => value + 1)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'The request could not be sent. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="wrap py-10 sm:py-14">
      <div className="max-w-3xl">
        <p className="eyebrow">For schools</p>
        <h1 className="display-2 mt-3">Register your institute</h1>
        <p className="lede mt-3 max-w-2xl">
          Tell us which institute you speak for and how to reach you. An administrator reads every
          request, and replies to the address you give here.
        </p>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          {sent ? (
            <div
              ref={successRef}
              tabIndex={-1}
              role="status"
              className="border border-forest/30 bg-forest/5 px-5 py-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:px-7"
            >
              <CheckCircle2 className="size-6 text-forest" aria-hidden="true" />
              <h2 className="display-3 mt-3">Request sent</h2>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
                It is on the administrator’s queue with the reference{' '}
                <span className="font-medium text-ink">{sent.slice(0, 8)}</span>. Nothing else is
                needed from you today: the reply goes to the email address on the form.
              </p>
              <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
                Approval does not create an account by itself. When a request is approved, the
                listing and the school account are set up by hand, and you will be told how to sign
                in.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button variant="outline" onClick={() => setSent(null)}>
                  Send another request
                </Button>
                <Button asChild variant="ghost">
                  <Link to="/schools">Back to the listings</Link>
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {formError ? <FormAlert>{formError}</FormAlert> : null}

              <fieldset className="space-y-5 border border-sand bg-white px-5 py-6 sm:px-7">
                <legend className="px-2 font-heading text-sm font-semibold text-navy">
                  The institute
                </legend>

                <FormField
                  id="institute-name"
                  label="Institute name"
                  value={draft.instituteName}
                  onChange={update('instituteName')}
                  error={errors.instituteName}
                  autoComplete="organization"
                  hint="As it appears on your own letterhead."
                  disabled={busy}
                />

                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField
                    id="institute-city"
                    label="City"
                    value={draft.city}
                    onChange={update('city')}
                    error={errors.city}
                    autoComplete="address-level2"
                    disabled={busy}
                  />
                  <FormField
                    id="institute-state"
                    label="State"
                    value={draft.state}
                    onChange={update('state')}
                    error={errors.state}
                    autoComplete="address-level1"
                    disabled={busy}
                  />
                </div>

                <FormField
                  id="institute-website"
                  label="Website"
                  value={draft.website}
                  onChange={update('website')}
                  error={errors.website}
                  autoComplete="url"
                  hint="Optional. A full address starting with https://."
                  required={false}
                  disabled={busy}
                />

                <fieldset className="space-y-2.5">
                  <legend className="text-sm font-medium text-navy">What are you asking for?</legend>
                  {LISTING_INTERESTS.map((option) => (
                    <label
                      key={option.value}
                      htmlFor={`interest-${option.value}`}
                      className={cn(
                        'flex cursor-pointer items-start gap-3 border px-4 py-3 text-[0.9375rem] leading-relaxed transition-colors',
                        draft.interest === option.value
                          ? 'border-forest bg-forest/5 text-ink'
                          : 'border-sand-deep bg-white text-ink hover:border-line-strong',
                      )}
                    >
                      <input
                        id={`interest-${option.value}`}
                        type="radio"
                        name="listing-interest"
                        value={option.value}
                        checked={draft.interest === option.value}
                        onChange={() => update('interest')(option.value)}
                        disabled={busy}
                        className="mt-1 size-4 accent-forest"
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                  {errors.interest ? (
                    <p className="text-xs font-medium text-red-700">{errors.interest}</p>
                  ) : null}
                </fieldset>

                {draft.interest === 'claim' ? (
                  <FormField
                    id="institute-claimed"
                    label="Which listing is yours?"
                    value={draft.claimedSlug}
                    onChange={update('claimedSlug')}
                    error={errors.claimedSlug}
                    hint="The school’s name is enough. It is a hint for the reviewer, not a claim we verify automatically."
                    disabled={busy}
                  />
                ) : null}
              </fieldset>

              <fieldset className="space-y-5 border border-sand bg-white px-5 py-6 sm:px-7">
                <legend className="px-2 font-heading text-sm font-semibold text-navy">
                  Who is asking
                </legend>

                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField
                    id="contact-name"
                    label="Your name"
                    value={draft.contactName}
                    onChange={update('contactName')}
                    error={errors.contactName}
                    autoComplete="name"
                    disabled={busy}
                  />
                  <div className="space-y-1.5">
                    <Label htmlFor="contact-role">Your role</Label>
                    <Select
                      id="contact-role"
                      value={draft.contactRole}
                      onChange={(event) => update('contactRole')(event.target.value)}
                      options={CONTACT_ROLES.map((role) => ({ value: role.value, label: role.label }))}
                      placeholder="Choose one"
                      aria-invalid={errors.contactRole ? true : undefined}
                      disabled={busy}
                    />
                    {errors.contactRole ? (
                      <p className="text-xs font-medium text-red-700">{errors.contactRole}</p>
                    ) : null}
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField
                    id="contact-email"
                    label="Email"
                    type="email"
                    value={draft.contactEmail}
                    onChange={update('contactEmail')}
                    error={errors.contactEmail}
                    autoComplete="email"
                    inputMode="email"
                    hint="Where the decision goes."
                    disabled={busy}
                  />
                  <FormField
                    id="contact-phone"
                    label="Phone"
                    type="tel"
                    value={draft.contactPhone}
                    onChange={update('contactPhone')}
                    error={errors.contactPhone}
                    autoComplete="tel"
                    inputMode="tel"
                    hint="Optional."
                    required={false}
                    disabled={busy}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="institute-message">Anything we should know</Label>
                  <textarea
                    id="institute-message"
                    rows={5}
                    value={draft.message}
                    onChange={(event) => update('message')(event.target.value)}
                    disabled={busy}
                    maxLength={MAX_MESSAGE_LENGTH}
                    aria-invalid={errors.message ? true : undefined}
                    aria-describedby={errors.message ? 'institute-message-error' : 'institute-message-hint'}
                    className={cn(
                      'w-full rounded-sm border border-sand-deep bg-white px-3 py-2 text-[0.9375rem] text-ink',
                      'focus:border-forest focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest',
                      errors.message && 'border-red-600',
                    )}
                    placeholder="Which boards you follow, the classes you take, what you would like the listing to say — optional."
                  />
                  {errors.message ? (
                    <p id="institute-message-error" className="text-xs font-medium text-red-700">
                      {errors.message}
                    </p>
                  ) : (
                    <p id="institute-message-hint" className="text-xs leading-relaxed text-muted">
                      Optional. {MAX_MESSAGE_LENGTH} characters at most.
                    </p>
                  )}
                </div>
              </fieldset>

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" variant="primary" disabled={busy} aria-busy={busy}>
                  {busy ? 'Sending…' : 'Send the request'}
                </Button>
                <p className="text-xs leading-relaxed text-muted">
                  You can follow the decision on this page.
                </p>
              </div>
            </form>
          )}

          <MyRequests refreshKey={refreshKey} />
        </div>

        <aside className="space-y-6">
          <div className="border border-sand bg-ivory-deep px-5 py-6">
            <Clock3 className="size-5 text-gold-deep" aria-hidden="true" />
            <h2 className="display-3 mt-3">What happens next</h2>
            <ol className="mt-3 space-y-3 text-sm leading-relaxed text-muted">
              <li>
                <span className="font-medium text-ink">1. A person reads it.</span> An administrator
                checks the details against the public listing, or against your website.
              </li>
              <li>
                <span className="font-medium text-ink">2. A decision is recorded.</span> You see it on
                this page, with any note the reviewer left.
              </li>
              <li>
                <span className="font-medium text-ink">3. The listing is set up by hand.</span>{' '}
                Creating a school account needs the project owner, so it is not instant — and no
                listing is published with details we cannot check.
              </li>
            </ol>
          </div>

          <div className="border border-sand bg-white px-5 py-6">
            <ShieldCheck className="size-5 text-forest" aria-hidden="true" />
            <h2 className="display-3 mt-3">Who can see this</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              You, and the administrators. Other signed-in people cannot read your request, and
              anonymous visitors cannot read any of it — the database enforces that, not this page.
            </p>
            <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted">
              <Mail className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              No email is sent from this preview. The decision appears here when it is made.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

/** The submitter's own rows, with the decision once there is one. */
function MyRequests({ refreshKey }: { refreshKey: number }) {
  const requests = useAsyncData(`my-institute-requests:${refreshKey}`, fetchInstituteApplications, {
    pollMs: 0,
  })

  if (requests.loading && !requests.data) {
    return (
      <div className="mt-10">
        <Skeleton rows={2} />
      </div>
    )
  }

  const rows = requests.data ?? []

  return (
    <section className="mt-12" aria-labelledby="my-requests-heading">
      <h2 id="my-requests-heading" className="display-3">
        Your requests
      </h2>

      {requests.error ? <FormAlert>{requests.error}</FormAlert> : null}

      {!requests.error && rows.length === 0 ? (
        <EmptyState
          className="mt-4"
          icon={<Building2 className="size-5" aria-hidden="true" />}
          title="Nothing sent yet"
          description="When you send a request it appears here, with its decision."
        />
      ) : null}

      <ul className="mt-4 space-y-3">
        {rows.map((row) => (
          <RequestRow key={row.id} row={row} />
        ))}
      </ul>
    </section>
  )
}

function RequestRow({ row }: { row: InstituteApplication }) {
  const meta = STATUS_META[row.status]

  return (
    <li className="border border-sand bg-white px-5 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={meta.tone}>{meta.label}</Badge>
        <span className="font-heading text-sm font-semibold text-navy">{row.instituteName}</span>
        <span className="text-xs text-muted">
          {row.city}, {row.state} · sent {formatDateTime(row.createdAt)}
        </span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted">{meta.help}</p>
      {row.reviewNote ? (
        <p className="mt-2 border-l-2 border-gold pl-3 text-sm leading-relaxed text-ink">
          {row.reviewNote}
        </p>
      ) : null}
    </li>
  )
}
