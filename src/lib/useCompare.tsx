import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  COMPARE_STORAGE_KEY,
  MAX_COMPARE,
  parseStoredCompare,
  removeFromCompare,
  toggleCompare,
} from '@/lib/compare'

interface CompareContextValue {
  slugs: string[]
  isCompared: (slug: string) => boolean
  toggle: (slug: string) => void
  remove: (slug: string) => void
  clear: () => void
  /** Replace the whole list, e.g. when opening a shared compare link. */
  replaceAll: (slugs: string[]) => void
  /** True while the "compare list is full" message should be shown. */
  isFull: boolean
  max: number
}

const CompareContext = createContext<CompareContextValue | null>(null)

/** Shared links are untrusted input: dedupe, keep known slugs only, cap at three. */
function dedupeCapped(slugs: readonly string[]): string[] {
  return [...new Set(slugs)].slice(0, MAX_COMPARE)
}

function readStored(): string[] {
  // The prerenderer runs these components in Node, where there is no storage.
  if (typeof window === 'undefined') return []
  try {
    return parseStoredCompare(window.localStorage.getItem(COMPARE_STORAGE_KEY))
  } catch {
    // Private mode or storage disabled: the list still works for this session.
    return []
  }
}

export function CompareProvider({ children }: { children: ReactNode }) {
  const [slugs, setSlugs] = useState<string[]>(readStored)
  const [isFull, setIsFull] = useState(false)

  useEffect(() => {
    try {
      window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(slugs))
    } catch {
      // Ignore: storage is a convenience, not a requirement.
    }
  }, [slugs])

  // Keep two open tabs in agreement.
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === COMPARE_STORAGE_KEY) {
        setSlugs(parseStoredCompare(event.newValue))
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  // The "list is full" warning should not stick around forever.
  useEffect(() => {
    if (!isFull) return
    const timer = window.setTimeout(() => setIsFull(false), 5000)
    return () => window.clearTimeout(timer)
  }, [isFull])

  const toggle = useCallback((slug: string) => {
    setSlugs((previous) => {
      const result = toggleCompare(previous, slug)
      setIsFull(result.rejected === 'full')
      return result.list
    })
  }, [])

  const value = useMemo<CompareContextValue>(
    () => ({
      slugs,
      isCompared: (slug: string) => slugs.includes(slug),
      toggle,
      remove: (slug: string) => setSlugs((previous) => removeFromCompare(previous, slug)),
      clear: () => setSlugs([]),
      replaceAll: (next: string[]) => setSlugs(dedupeCapped(next)),
      isFull,
      max: MAX_COMPARE,
    }),
    [slugs, toggle, isFull],
  )

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>
}

export function useCompare(): CompareContextValue {
  const context = useContext(CompareContext)
  if (!context) throw new Error('useCompare must be used inside <CompareProvider>')
  return context
}
