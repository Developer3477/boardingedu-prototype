import { useEffect, useState } from 'react'
import { usePrefersReducedMotion } from '@/lib/usePrefersReducedMotion'

const SESSION_KEY = 'boardingedu-one:opening-shown:v1'

/** Milliseconds the opening stays on screen before it leaves by itself. */
export const OPENING_DURATION_MS = 1600

function prefersReducedMotionNow(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function alreadyShown(): boolean {
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === '1'
  } catch {
    // Private mode: showing it once per page load is better than failing.
    return false
  }
}

function rememberShown() {
  try {
    window.sessionStorage.setItem(SESSION_KEY, '1')
  } catch {
    // Ignore: the sequence is decoration, never a requirement.
  }
}

/**
 * The opening: one navy panel with the wordmark and a gold rule that draws
 * itself, gone in under two seconds. It is decoration, so every rule about it
 * is about not being in the way:
 *
 *   * it never runs for someone who asked for reduced motion;
 *   * it runs at most once per browser session;
 *   * anyone can dismiss it with a click, Escape, or the Skip button;
 *   * it holds no focus and traps nobody;
 *   * if it is dismissed, the page behind it is already fully rendered.
 */
export function OpeningSequence() {
  const reduceMotion = usePrefersReducedMotion()
  const [phase, setPhase] = useState<'hidden' | 'playing' | 'done'>('hidden')

  useEffect(() => {
    if (reduceMotion || prefersReducedMotionNow() || alreadyShown()) {
      setPhase('done')
      return
    }
    rememberShown()
    setPhase('playing')
    const timer = window.setTimeout(() => setPhase('done'), OPENING_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [reduceMotion])

  useEffect(() => {
    if (phase !== 'playing') return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setPhase('done')
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [phase])

  if (phase !== 'playing') return null

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-navy-deep px-6 text-ivory"
      data-testid="opening-sequence"
      onClick={() => setPhase('done')}
    >
      <p className="eyebrow text-gold">Boarding school discovery</p>

      <p className="mt-4 font-heading text-[2rem] font-extrabold leading-none tracking-[-0.02em] sm:text-[2.75rem]">
        BoardingEdu
        <span className="ml-3 align-middle eyebrow text-gold">One</span>
      </p>

      <span
        aria-hidden="true"
        className="opening-rule mt-6 block h-px w-40 origin-left bg-gold"
      />

      <p className="mt-6 max-w-sm text-center text-sm leading-relaxed text-mist">
        A working prototype. Every school, fee and person here is fictional demo data.
      </p>

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          setPhase('done')
        }}
        className="mt-10 rounded-sm border border-ivory/30 px-4 py-2 font-heading text-sm font-semibold text-ivory transition-colors hover:border-ivory hover:bg-ivory/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
      >
        Skip
      </button>
    </div>
  )
}
