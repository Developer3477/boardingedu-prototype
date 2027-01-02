import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { describeAuthError } from '@/lib/authMessages'
import { signOutEverywhere, type SignOutResult } from '@/lib/signOut'

export const APP_ROLES = ['parent', 'school', 'agent', 'admin'] as const
export type AppRole = (typeof APP_ROLES)[number]

export const ROLE_LABELS: Record<AppRole, string> = {
  parent: 'Parent or guardian',
  school: 'School staff',
  agent: 'Education agent',
  admin: 'Administrator',
}

export interface Profile {
  id: string
  role: AppRole
  full_name: string
  phone: string | null
  city: string | null
}

/**
 * `disabled` means the build had no Supabase configuration at all. It is a
 * normal state, not an error: the public site is designed to run without it.
 */
export type AuthStatus = 'disabled' | 'loading' | 'signed-out' | 'signed-in'

interface AuthContextValue {
  status: AuthStatus
  session: Session | null
  profile: Profile | null
  profileError: string | null
  signOut: () => Promise<SignOutResult>
  reloadProfile: () => void
  applyProfile: (profile: Profile) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function isAppRole(value: unknown): value is AppRole {
  return typeof value === 'string' && (APP_ROLES as readonly string[]).includes(value)
}

function toProfile(row: Record<string, unknown>): Profile {
  return {
    id: String(row.id ?? ''),
    role: isAppRole(row.role) ? row.role : 'parent',
    full_name: typeof row.full_name === 'string' ? row.full_name : '',
    phone: typeof row.phone === 'string' ? row.phone : null,
    city: typeof row.city === 'string' ? row.city : null,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(supabase ? 'loading' : 'disabled')
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    if (!supabase) return
    let alive = true

    // getSession() reads the stored session; it does not block the page and it
    // does not need the network unless a refresh is due. Public pages render
    // straight away because nothing here is awaited before paint.
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!alive) return
        setSession(data.session ?? null)
        setStatus(data.session ? 'signed-in' : 'signed-out')
      })
      .catch(() => {
        if (alive) setStatus('signed-out')
      })

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      // Only synchronous state updates in here: this callback runs inside the
      // auth client's lock, so awaiting another auth call would deadlock it.
      setSession(nextSession ?? null)
      setStatus(nextSession ? 'signed-in' : 'signed-out')
    })

    return () => {
      alive = false
      data.subscription.unsubscribe()
    }
  }, [])

  const userId = session?.user.id ?? null

  useEffect(() => {
    if (!supabase || !userId) {
// eslint-disable-next-line react-hooks/set-state-in-effect -- the signed-out state has no profile, and the previous one must not linger
      setProfile(null)
      setProfileError(null)
      return
    }

    let alive = true
    setProfileError(null)

    supabase
      .from('profiles')
      .select('id, role, full_name, phone, city')
      .eq('id', userId)
      .single()
      .then(({ data, error }) => {
        if (!alive) return
        if (error) {
          setProfile(null)
          setProfileError(describeAuthError(error))
          return
        }
        setProfile(toProfile(data as Record<string, unknown>))
      })

    return () => {
      alive = false
    }
  }, [userId, reloadToken])

  /**
   * Signs this browser out even when the revoke call fails, and reports which
   * happened. The local state is cleared first-class rather than left to
   * `onAuthStateChange`, because that event never fires for a failed revoke —
   * which is how a signed-in user ends up unable to sign out.
   */
  const signOut = useCallback(async (): Promise<SignOutResult> => {
    if (!supabase) {
      setSession(null)
      setStatus('signed-out')
      setProfile(null)
      setProfileError(null)
      return { revoked: true, localCleared: 0 }
    }

    const result = await signOutEverywhere(supabase)
    setSession(null)
    setStatus('signed-out')
    setProfile(null)
    setProfileError(null)
    return result
  }, [])

  const reloadProfile = useCallback(() => setReloadToken((token) => token + 1), [])
  const applyProfile = useCallback((next: Profile) => setProfile(next), [])

  const value = useMemo<AuthContextValue>(
    () => ({ status, session, profile, profileError, signOut, reloadProfile, applyProfile }),
    [status, session, profile, profileError, signOut, reloadProfile, applyProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
