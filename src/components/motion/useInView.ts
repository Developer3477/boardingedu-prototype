import { useEffect, useRef, useState } from 'react'

/**
 * "Has this element been close enough to the viewport yet?" — the one primitive
 * every drawing effect in this layer needs.
 *
 * It answers `false` on the server and in a DOM without IntersectionObserver
 * (jsdom), and the caller is expected to render its *finished* state in that
 * case. An effect that only exists while being watched is a liability: a
 * reader with a broken observer would get an empty page.
 */
export function useInView<T extends Element = HTMLDivElement>(margin = '-80px') {
  const ref = useRef<T | null>(null)
  // A DOM without IntersectionObserver (jsdom, or a very old browser) starts in
  // the finished state, so nothing has to update state from an effect to be
  // visible.
  const [inView, setInView] = useState(
    () => typeof IntersectionObserver === 'undefined' || typeof window === 'undefined',
  )

  useEffect(() => {
    const node = ref.current
    if (!node || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true)
            observer.disconnect()
          }
        }
      },
      { rootMargin: margin, threshold: 0.15 },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [margin])

  return { ref, inView }
}
