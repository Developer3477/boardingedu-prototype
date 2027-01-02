import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AccountsNotConfigured, AuthCard, FormAlert } from '@/components/auth/AuthCard'
import { FormField } from '@/components/auth/FormField'
import { Button } from '@/components/ui/button'
import { PageLoading } from '@/components/states'
import { useAuth } from '@/lib/auth'
import {
  MIN_PASSWORD_LENGTH,
  describeAuthError,
  validatePassword,
  validatePasswordConfirmation,
} from '@/lib/authMessages'
import { supabase } from '@/lib/supabase'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

/**
 * The link in the email lands on `…/?code=…` with `#/reset-password` after it.
 * The Supabase client exchanges the code for a short-lived session when it
 * initialises (PKCE), so this page only has to wait for `status` to settle:
 * signed-in means the link worked, signed-out means it was used or expired.
 */
export function ResetPasswordPage() {
  useDocumentTitle('Choose a new password')
  const { status, session } = useAuth()

  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [errors, setErrors] = useState<Record<string, string | null>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  if (status === 'disabled') return <AccountsNotConfigured />

  if (status === 'loading') return <PageLoading />

  if (status === 'signed-out') {
    return (
      <AuthCard
        title="This link no longer works"
        intro="Reset links work once and then expire. Nothing has changed on your account."
        footer={
          <>
            Need to sign in instead?{' '}
            <Link
              to="/signin"
              className="font-medium text-navy underline decoration-sand-deep underline-offset-4 hover:decoration-forest"
            >
              Back to sign in
            </Link>
            .
          </>
        }
      >
        <Button asChild variant="primary" className="w-full">
          <Link to="/forgot-password">Send me a new link</Link>
        </Button>
      </AuthCard>
    )
  }

  if (done) {
    return (
      <AuthCard
        title="Password changed"
        intro="Your new password is saved. You are signed in on this device."
      >
        <Button asChild variant="primary" className="w-full">
          <Link to="/app">Go to your account</Link>
        </Button>
      </AuthCard>
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy) return

    const nextErrors = {
      password: validatePassword(password),
      confirmation: validatePasswordConfirmation(password, confirmation),
    }
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) return

    setBusy(true)
    setFormError(null)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)

    if (error) {
      setFormError(describeAuthError(error))
      return
    }
    setPassword('')
    setConfirmation('')
    setDone(true)
  }

  return (
    <AuthCard
      title="Choose a new password"
      intro={
        session?.user.email
          ? `Setting a new password for ${session.user.email}.`
          : 'Setting a new password for your account.'
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError ? <FormAlert>{formError}</FormAlert> : null}

        <FormField
          id="reset-password"
          label="New password"
          type="password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
          error={errors.password ?? null}
          disabled={busy}
        />

        <FormField
          id="reset-confirmation"
          label="Repeat the new password"
          type="password"
          value={confirmation}
          onChange={setConfirmation}
          autoComplete="new-password"
          error={errors.confirmation ?? null}
          disabled={busy}
        />

        <Button type="submit" variant="primary" className="w-full" disabled={busy} aria-busy={busy}>
          {busy ? 'Saving…' : 'Save the new password'}
        </Button>
      </form>
    </AuthCard>
  )
}
