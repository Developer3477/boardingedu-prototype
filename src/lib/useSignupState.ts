import { useEffect, useState } from 'react'
import { loadSignupState, type SignupState } from '@/lib/signups'

/**
 * The sign-up state, read once per page load.
 *
 * While it is `unknown` — the first paint, a build without Supabase, a request
 * that failed — callers render what they rendered before. Nothing waits for
 * this before showing a form.
 */
export function useSignupState(): SignupState {
  const [state, setState] = useState<SignupState>('unknown')

  useEffect(() => {
    let active = true
    void loadSignupState().then((next) => {
      if (active) setState(next)
    })
    return () => {
      active = false
    }
  }, [])

  return state
}
