import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AccountsNotConfigured, AuthCard, FormAlert } from '@/components/auth/AuthCard'
import { FormField } from '@/components/auth/FormField'
import { SignOutButton } from '@/components/auth/SignOutButton'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth'
import { describeAuthError, validateEmail } from '@/lib/authMessages'
import { supabase } from '@/lib/supabase'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export function SignInPage() {
  useDocumentTitle('Sign in')
  const { status } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const state = location.state as { from?: string } | null
  const from = state?.from && state.from !== '/signin' ? state.from : '/app'

  if (status === 'disabled') return <AccountsNotConfigured />
  // Deliberately NOT a redirect. A redirect here means that anyone holding a
  // session they cannot clear — a failed revoke, a shared laptop, a demo account
  // someone else left open — can never reach this form, so "switch user" is
  // impossible. Offer the way out instead.
  if (status === 'signed-in') return <AlreadySignedIn from={from} />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy) return

    const nextEmailError = validateEmail(email)
    const nextPasswordError = password ? null : 'Enter your password.'
    setEmailError(nextEmailError)
    setPasswordError(nextPasswordError)
    if (nextEmailError || nextPasswordError) return

    setBusy(true)
    setFormError(null)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)

    if (error) {
      setFormError(describeAuthError(error))
      return
    }
    navigate(from, { replace: true })
  }

  return (
    <AuthCard
      title="Sign in"
      intro="Parents, school staff, education agents and administrators all sign in here. Your role decides what you see."
      footer={
        <>
          No account yet?{' '}
          <Link to="/signup" className="font-medium text-navy underline decoration-sand-deep underline-offset-4 hover:decoration-forest">
            Create a parent account
          </Link>
          .
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError ? <FormAlert>{formError}</FormAlert> : null}

        <FormField
          id="signin-email"
          label="Email address"
          type="email"
          value={email}
          onChange={setEmail}
          autoComplete="email"
          error={emailError}
          disabled={busy}
        />

        <div className="space-y-1.5">
          <FormField
            id="signin-password"
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            error={passwordError}
            disabled={busy}
          />
          <p className="text-right text-xs">
            <Link
              to="/forgot-password"
              className="font-medium text-navy underline decoration-sand-deep underline-offset-4 hover:decoration-forest"
            >
              Forgot your password?
            </Link>
          </p>
        </div>

        <Button type="submit" variant="primary" className="w-full" disabled={busy} aria-busy={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </AuthCard>
  )
}

/**
 * Shown instead of the form when a session already exists. Signing out here keeps
 * you on the page, so the form appears underneath — one click to switch account,
 * which is what a shared laptop needs.
 */
function AlreadySignedIn({ from }: { from: string }) {
  const { session } = useAuth()

  return (
    <AuthCard
      title="You are already signed in"
      intro={
        session?.user.email
          ? `Signed in as ${session.user.email}. Sign out to use a different account.`
          : 'This browser already holds a session. Sign out to use a different account.'
      }
      footer={
        <>
          Not you?{' '}
          <Link
            to="/about"
            className="font-medium text-navy underline decoration-sand-deep underline-offset-4 hover:decoration-forest"
          >
            Read what this site stores
          </Link>
          .
        </>
      }
    >
      <div className="flex flex-wrap gap-3">
        <Button asChild variant="primary">
          <Link to={from}>Go to my account</Link>
        </Button>
        <SignOutButton variant="outline" size="md" label="Sign out and switch account" showNotice afterSignOut={() => undefined} />
      </div>
    </AuthCard>
  )
}
