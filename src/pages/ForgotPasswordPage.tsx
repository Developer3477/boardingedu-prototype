import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AccountsNotConfigured, AuthCard, FormAlert, FormNotice } from '@/components/auth/AuthCard'
import { FormField } from '@/components/auth/FormField'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth'
import { authRedirectUrl, describeAuthError, validateEmail } from '@/lib/authMessages'
import { supabase } from '@/lib/supabase'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

/**
 * The wording is deliberately the same whether or not the address has an
 * account: a form that says "no such user" confirms who is registered.
 */
export function ForgotPasswordPage() {
  useDocumentTitle('Reset your password')
  const { status } = useAuth()

  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (status === 'disabled') return <AccountsNotConfigured />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy) return

    const nextError = validateEmail(email)
    setEmailError(nextError)
    if (nextError) return

    setBusy(true)
    setFormError(null)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: authRedirectUrl('/reset-password'),
    })
    setBusy(false)

    if (error) {
      setFormError(describeAuthError(error))
      return
    }
    setSentTo(email.trim())
  }

  return (
    <AuthCard
      title="Reset your password"
      intro="Enter the email address on your account and we will send a link to set a new password."
      footer={
        <>
          Remembered it?{' '}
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
      {sentTo ? (
        <>
          <FormNotice>
            If an account exists for {sentTo}, a reset link is on its way. It works once, and it
            expires.
          </FormNotice>
          <p className="text-[0.9375rem] leading-relaxed text-muted">
            Supabase sends only a few emails per hour on the free plan, so give it a minute before
            trying again.
          </p>
          <Button variant="outline" className="mt-5 w-full" onClick={() => setSentTo(null)}>
            Use a different address
          </Button>
        </>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {formError ? <FormAlert>{formError}</FormAlert> : null}

          <FormField
            id="forgot-email"
            label="Email address"
            type="email"
            value={email}
            onChange={setEmail}
            autoComplete="email"
            error={emailError}
            disabled={busy}
          />

          <Button type="submit" variant="primary" className="w-full" disabled={busy} aria-busy={busy}>
            {busy ? 'Sending…' : 'Send the reset link'}
          </Button>
        </form>
      )}
    </AuthCard>
  )
}
