/**
 * Cross-document-style transitions between a card and the profile it opens.
 *
 * The View Transitions API is not in every browser yet, and it must never be the
 * thing that makes navigation work: every helper here falls back to running the
 * navigation immediately. Reduced motion wins over everything.
 */
export function supportsViewTransitions(): boolean {
  if (typeof document === 'undefined') return false
  return typeof document.startViewTransition === 'function'
}

export function withViewTransition(run: () => void, options: { reduceMotion?: boolean } = {}): void {
  if (options.reduceMotion || !supportsViewTransitions()) {
    run()
    return
  }

  try {
    document.startViewTransition(() => {
      run()
    })
  } catch {
    // A half-supported implementation must not stop the navigation.
    run()
  }
}

/**
 * A click worth intercepting: a plain primary-button click with no modifier.
 * Everything else (new tab, middle click, ctrl-click) is left to the browser.
 */
export function isPlainLeftClick(event: {
  button: number
  metaKey: boolean
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
  defaultPrevented: boolean
}): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey &&
    !event.defaultPrevented
  )
}

/** The shared name that makes a card plate and a profile plate morph into each other. */
export function plateTransitionName(slug: string): string {
  return `plate-${slug}`
}
