import { useEffect, useState } from 'react'
import { BrandMark } from '@/components/brand/BrandMark'
import {
  PRODUCT_NAME_FIRST,
  PRODUCT_NAME_SECOND,
  PRODUCT_TAGLINE,
} from '@/lib/brand'
import { useMotionEnabled } from '@/lib/motion'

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
  const reduceMotion = !useMotionEnabled()
  const [phase, setPhase] = useState<'hidden' | 'playing' | 'done'>('hidden')

  useEffect(() => {
    if (reduceMotion || prefersReducedMotionNow() || alreadyShown()) {
// eslint-disable-next-line react-hooks/set-state-in-effect -- deciding whether the overlay runs at all is the effect's purpose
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

  // Tapping anywhere dismisses the panel. Keyboard users already have two ways
  // out — Escape (bound on window above) and the Skip button below — so this
  // handler is an extra for mouse and touch, not the only exit. Giving the
  // overlay a tabIndex or an interactive role would add a focusable node, which
  // the motion contract forbids, so the two rules are silenced for this element
  // only, with the reason recorded here.
  /* eslint-disable jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */
  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-navy-deep px-6 text-ivory"
      data-testid="opening-sequence"
      onClick={() => setPhase('done')}
    >
      <BrandMark className="size-16 text-ivory" />

      <p className="eyebrow mt-6 text-gold">{PRODUCT_TAGLINE}</p>

      <p className="mt-4 font-heading text-[2rem] font-extrabold uppercase leading-none tracking-[0.08em] sm:text-[2.75rem]">
        {PRODUCT_NAME_FIRST}
        <span className="ml-3 text-gold">{PRODUCT_NAME_SECOND}</span>
      </p>

      <span
        aria-hidden="true"
        className="opening-rule mt-6 block h-px w-40 origin-left bg-gold"
      />

      <p className="mt-6 max-w-sm text-center text-sm leading-relaxed text-mist">
        Every school, fee and person listed here is fictional sample data.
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
  /* eslint-enable jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */
}
