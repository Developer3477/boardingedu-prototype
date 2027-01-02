import { LogOut } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth'

/**
 * One sign-out button, used in the header, the account page and the sign-in
 * page's "switch account" card — so there is exactly one place that can get the
 * behaviour wrong, and it is this file.
 *
 * Two things it does that the old inline handler did not:
 *
 *  - It is a `type="button"`. The account page's sign-out used to sit inside the
 *    "Your details" form with no type, so HTML made it a submit and a sign-out
 *    click also submitted the save form.
 *  - It always finishes. If the server could not be reached, the browser is
 *    signed out anyway and the button says so rather than spinning forever.
 */
export function SignOutButton({
  variant = 'ghost',
  size = 'sm',
  className,
  label = 'Sign out',
  showNotice = false,
  afterSignOut,
}: {
  variant?: 'primary' | 'forest' | 'outline' | 'subtle' | 'ghost' | 'onDark' | 'onDarkOutline' | 'link' | 'danger'
  size?: 'sm' | 'md' | 'lg' | 'icon'
  className?: string
  label?: string
  /** Render the "signed out here, server unreachable" line. */
  showNotice?: boolean
  afterSignOut?: () => void
}): ReactNode {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  async function handleClick() {
    if (busy) return
    setBusy(true)
    setNotice(null)

    const result = await signOut()
    setBusy(false)

    if (!result.revoked) {
      setNotice('Signed out on this device. The server could not be reached, so other devices may still be signed in.')
    }

    if (afterSignOut) afterSignOut()
    else navigate('/', { replace: true })
  }

  return (
    <span className="inline-flex flex-col gap-1">
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        onClick={handleClick}
        disabled={busy}
        aria-busy={busy}
      >
        <LogOut aria-hidden="true" />
        {busy ? 'Signing out…' : label}
      </Button>
      {showNotice && notice ? (
        <span role="status" className="max-w-xs text-xs leading-relaxed text-muted">
          {notice}
        </span>
      ) : null}
    </span>
  )
}
