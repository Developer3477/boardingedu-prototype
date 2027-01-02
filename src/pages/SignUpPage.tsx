import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AccountsNotConfigured, AuthCard, FormAlert, FormNotice } from '@/components/auth/AuthCard'
import { FormField } from '@/components/auth/FormField'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth'
import {
  MIN_PASSWORD_LENGTH,
  authRedirectUrl,
  describeAuthError,
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
} from '@/lib/authMessages'
import { supabase } from '@/lib/supabase'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { useSignupState } from '@/lib/useSignupState'

/**
 * Public signup creates parents. School, agent and admin accounts are made by
 * the project owner, and the database enforces that: the role column cannot be
 * written by a client at all.
 */
export function SignUpPage() {
  useDocumentTitle('Create an account')
  const { status } = useAuth()
  const navigate = useNavigate()
  const signupState = useSignupState()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [errors, setErrors] = useState<Record<string, string | null>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [awaitingEmail, setAwaitingEmail] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [resending, setResending] = useState(false)

  if (status === 'disabled') return <AccountsNotConfigured />
  if (status === 'signed-in') return <Navigate to="/app" replace />

  /*
    Sign-ups closed is a project setting, not an error: the form below would
    answer `signup_disabled` and change nothing. Say what is true instead —
    browsing stays open, existing accounts still sign in.
  */
  if (signupState === 'closed') {
    return (
      <AuthCard
        title="This preview is browse-only"
        intro="Accounts are closed on this deployment, so the form that used to live here is switched off. Everything you can read without an account is open: the schools, the compare list, the quiz and the guides."
        footer={
          <>
            Have an account already?{' '}
            <Link
              to="/signin"
              className="font-medium text-navy underline decoration-sand-deep underline-offset-4 hover:decoration-forest"
            >
              Sign in
            </Link>
            .
          </>
        }
      >
        <h2 className="display-3">What still works without an account</h2>
        <ul className="mt-3 space-y-2 text-[0.9375rem] leading-relaxed text-muted">
          <li>Every school page, filter and comparison, with its demo label.</li>
          <li>The matching quiz, and its result as a shortlist you can browse.</li>
          <li>Dark and light mode, keyboard navigation, reduced motion.</li>
        </ul>
        <p className="mt-5 text-[0.9375rem] leading-relaxed text-muted">
          Sending an enquiry, shortlisting and the parent, school, agent and admin dashboards all
          need a signed-in account, because an enquiry carries a child’s name and a family’s contact
          details.
        </p>
        <Button asChild variant="primary" className="mt-6 w-full">
          <Link to="/signin">Sign in with an existing account</Link>
        </Button>
      </AuthCard>
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy) return

    const nextErrors = {
      name: fullName.trim() ? null : 'Enter your name.',
      email: validateEmail(email),
      password: validatePassword(password),
      confirmation: validatePasswordConfirmation(password, confirmation),
    }
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) return

    setBusy(true)
    setFormError(null)
    setNotice(null)

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: authRedirectUrl('/app'),
      },
    })
    setBusy(false)

    if (error) {
      setFormError(describeAuthError(error))
      return
    }

    // With email confirmation on, there is no session yet.
    if (data.session) {
      navigate('/app', { replace: true })
      return
    }
    setAwaitingEmail(email.trim())
  }

  async function handleResend() {
    if (!supabase || !awaitingEmail || resending) return
    setResending(true)
    setFormError(null)
    setNotice(null)
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: awaitingEmail,
      options: { emailRedirectTo: authRedirectUrl('/app') },
    })
    setResending(false)
    if (error) {
      setFormError(describeAuthError(error))
      return
    }
    setNotice('That confirmation email is sent again. Give it a minute, and check the spam folder.')
  }

  if (awaitingEmail) {
    return (
      <AuthCard
        title="Check your inbox"
        intro={`We sent a confirmation link to ${awaitingEmail}. Open it and you will land back here, signed in.`}
        footer={
          <>
            Wrong address?{' '}
            <button
              type="button"
              onClick={() => {
                setAwaitingEmail(null)
                setEmail('')
                setPassword('')
                setConfirmation('')
              }}
              className="font-medium text-navy underline decoration-sand-deep underline-offset-4 hover:decoration-forest"
            >
              Start again
            </button>
            .
          </>
        }
      >
        {formError ? <FormAlert>{formError}</FormAlert> : null}
        {notice ? <FormNotice>{notice}</FormNotice> : null}
        <p className="text-[0.9375rem] leading-relaxed text-muted">
          Nothing in your inbox? The free plan only sends a handful of emails per hour, so give it a
          few minutes before asking for another.
        </p>
        <Button
          variant="outline"
          className="mt-5 w-full"
          onClick={handleResend}
          disabled={resending}
          aria-busy={resending}
        >
          {resending ? 'Sending…' : 'Send the email again'}
        </Button>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title="Create a parent account"
      intro="An account lets you save schools, send an enquiry and follow its status. It takes a minute."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/signin"
            className="font-medium text-navy underline decoration-sand-deep underline-offset-4 hover:decoration-forest"
          >
            Sign in
          </Link>
          .
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError ? <FormAlert>{formError}</FormAlert> : null}

        <FormField
          id="signup-name"
          label="Your name"
          value={fullName}
          onChange={setFullName}
          autoComplete="name"
          error={errors.name ?? null}
          disabled={busy}
        />

        <FormField
          id="signup-email"
          label="Email address"
          type="email"
          value={email}
          onChange={setEmail}
          autoComplete="email"
          hint="We send one confirmation email to this address."
          error={errors.email ?? null}
          disabled={busy}
        />

        <FormField
          id="signup-password"
          label="Password"
          type="password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
          error={errors.password ?? null}
          disabled={busy}
        />

        <FormField
          id="signup-confirmation"
          label="Repeat the password"
          type="password"
          value={confirmation}
          onChange={setConfirmation}
          autoComplete="new-password"
          error={errors.confirmation ?? null}
          disabled={busy}
        />

        <Button type="submit" variant="primary" className="w-full" disabled={busy} aria-busy={busy}>
          {busy ? 'Creating your account…' : 'Create account'}
        </Button>

        <p className="text-xs leading-relaxed text-muted">
          Do not use a password you use anywhere else — these accounts are for demonstration.
        </p>
      </form>
    </AuthCard>
  )
}
