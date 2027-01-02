import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { AuthCard, FormAlert, FormNotice } from '@/components/auth/AuthCard'
import { SignOutButton } from '@/components/auth/SignOutButton'
import { FormField } from '@/components/auth/FormField'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PageLoading } from '@/components/states'
import { ROLE_LABELS, useAuth } from '@/lib/auth'
import { ROLE_AREA_LABEL, roleHome } from '@/lib/roleRoutes'
import { describeAuthError } from '@/lib/authMessages'
import { supabase } from '@/lib/supabase'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

/**
 * The one signed-in screen that Phase 2 owns: who you are, what role you have,
 * and your name. Every control here really saves something. The dashboards that
 * use the role arrive in the role dashboards — saying so is better than shipping a screen
 * that only looks finished.
 */
export function AccountPage() {
  useDocumentTitle('Your account')
  const { session, profile, profileError, reloadProfile, applyProfile } = useAuth()

  const [fullName, setFullName] = useState(profile?.full_name ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [city, setCity] = useState(profile?.city ?? '')
  const [nameError, setNameError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (profileError) {
    return (
      <AuthCard
        title="We could not load your profile"
        intro="Your account exists, but the details did not come back. Nothing is lost — try again."
      >
        <div className="mb-5 flex items-start gap-2.5 border border-red-200 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-900">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-700" aria-hidden="true" />
          <span>{profileError}</span>
        </div>
        <Button variant="primary" onClick={reloadProfile}>
          Try again
        </Button>
      </AuthCard>
    )
  }

  if (!profile) return <PageLoading />

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || !session || busy) return

    const trimmedName = fullName.trim()
    if (trimmedName.length < 2) {
      setNameError('Enter the name you want the school to see.')
      return
    }
    setNameError(null)
    setFormError(null)
    setNotice(null)
    setBusy(true)

    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: trimmedName,
        phone: phone.trim() || null,
        city: city.trim() || null,
      })
      .eq('id', session.user.id)

    setBusy(false)

    if (error) {
      setFormError(describeAuthError(error))
      return
    }

    if (profile) {
      applyProfile({
        ...profile,
        full_name: trimmedName,
        phone: phone.trim() || null,
        city: city.trim() || null,
      })
    }
    setNotice('Saved.')
  }

  return (
    <div className="wrap py-12 sm:py-16">
      <div className="mx-auto w-full max-w-2xl">
        <p className="eyebrow">Your account</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="display-2">{profile.full_name || 'Your account'}</h1>
          <Badge variant="soft">{ROLE_LABELS[profile.role]}</Badge>
        </div>
        <p className="lede mt-3">
          {session?.user.email ? `Signed in as ${session.user.email}.` : 'Signed in.'}
        </p>

        <div className="mt-8 border border-sand bg-white px-6 py-7 sm:px-8">
          <h2 className="display-3">Your details</h2>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
            Schools see this name on the enquiries you send. Your email address is not editable here.
          </p>

          <form onSubmit={handleSave} noValidate className="mt-6 space-y-5">
            {formError ? <FormAlert>{formError}</FormAlert> : null}
            {notice ? <FormNotice>{notice}</FormNotice> : null}

            <FormField
              id="account-name"
              label="Your name"
              value={fullName}
              onChange={setFullName}
              autoComplete="name"
              error={nameError}
              disabled={busy}
            />

            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                id="account-phone"
                label="Phone (optional)"
                type="tel"
                value={phone}
                onChange={setPhone}
                autoComplete="tel"
                required={false}
                disabled={busy}
              />
              <FormField
                id="account-city"
                label="City (optional)"
                value={city}
                onChange={setCity}
                autoComplete="address-level2"
                required={false}
                disabled={busy}
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <Button type="submit" variant="primary" disabled={busy} aria-busy={busy}>
                {busy ? 'Saving…' : 'Save changes'}
              </Button>
            </div>
          </form>
        </div>

        {/*
          Sign-out sits outside the details form, on purpose. Inside it, a button
          with no type attribute is a submit button, so signing out also saved
          the form — and the two raced.
        */}
        <div className="mt-6 flex flex-col gap-2 border border-sand bg-white px-6 py-5 sm:px-8">
          <h2 className="display-3">Sign out</h2>
          <p className="text-[0.9375rem] leading-relaxed text-muted">
            Signs this browser out. If you opened the site on another device, sign out there too.
          </p>
          <div className="mt-2">
            <SignOutButton variant="outline" size="md" showNotice />
          </div>
        </div>

        <div className="mt-8 border border-dashed border-sand-deep bg-white/60 px-6 py-6">
          <h2 className="display-3">What is next for your role</h2>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
            Your role decides what the database lets you read and write, and the screens below simply
            follow it: parents send an enquiry and follow its status, school staff work the enquiries
            for their own school, education agents work the leads assigned to them, and administrators
            see everything.
          </p>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
            The button below opens your area. The public directory stays exactly as it is, whether or
            not you are signed in.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild variant="primary" size="sm">
              <Link to={roleHome(profile.role)}>Go to {ROLE_AREA_LABEL[profile.role]}</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/schools">Browse schools</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link to="/about">About this site</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
