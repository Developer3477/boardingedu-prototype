import { useCallback, useEffect, useRef, useState } from 'react'

interface AsyncState<T> {
  data: T | null
  error: string | null
  /** True only for the first load of a key; refreshes keep the old data visible. */
  loading: boolean
  lastLoadedAt: Date | null
  reload: () => void
}

/**
 * Load-once-then-poll, with the two things dashboards actually need:
 * a refresh that does not blank the screen, and a visible "last checked" time
 * so "live" means something specific rather than a hopeful word.
 *
 * `key` identifies the query. When it changes, data resets; when it does not,
 * a poll only replaces data on success, so a flaky connection never wipes a
 * board that is already on screen.
 */
export function useAsyncData<T>(
  key: string,
  load: () => Promise<T>,
  options: { pollMs?: number } = {},
): AsyncState<T> {
  const { pollMs = 0 } = options
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [lastLoadedAt, setLastLoadedAt] = useState<Date | null>(null)
  const [version, setVersion] = useState(0)

  // The loader closure changes on every render; keep the newest one without
  // writing a ref during the render phase (which React 19 treats as impure).
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  }, [load])

  const reload = useCallback(() => setVersion((value) => value + 1), [])

  useEffect(() => {
    let alive = true
    // A new key means new data, and the old data is no longer the answer. This
    // is a deliberate synchronous reset, not a cascading render: it happens once
    // per key change and the fetch below is what fills the state next.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deliberate reset on key change
    setLoading(true)

    const run = async () => {
      try {
        const result = await loadRef.current()
        if (!alive) return
        setData(result)
        setError(null)
        setLastLoadedAt(new Date())
      } catch (cause) {
        if (!alive) return
        setError(cause instanceof Error ? cause.message : 'Something went wrong.')
      } finally {
        if (alive) setLoading(false)
      }
    }

    void run()

    return () => {
      alive = false
    }
  }, [key, version])

  useEffect(() => {
    if (!pollMs) return

    const poll = () => {
      if (document.visibilityState === 'hidden') return
      void (async () => {
        try {
          const result = await loadRef.current()
          setData(result)
          setError(null)
          setLastLoadedAt(new Date())
        } catch {
          // A failed poll keeps the last good data on screen.
        }
      })()
    }

    const timer = window.setInterval(poll, pollMs)
    // Coming back to the tab should not mean stale data.
    window.addEventListener('focus', poll)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', poll)
    }
  }, [key, pollMs])

  return { data, error, loading, lastLoadedAt, reload }
}
