import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  applyTheme,
  readStoredTheme,
  resolveTheme,
  storeTheme,
  systemPrefersDark,
  type ResolvedTheme,
  type ThemeChoice,
} from '@/lib/theme'

interface ThemeValue {
  choice: ThemeChoice
  resolved: ResolvedTheme
  setChoice: (choice: ThemeChoice) => void
  /** Flips between light and dark, and stops following the system. */
  toggle: () => void
}

const ThemeContext = createContext<ThemeValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [choice, setChoiceState] = useState<ThemeChoice>(() => readStoredTheme())
  const [prefersDark, setPrefersDark] = useState(() => systemPrefersDark())

  // Follow the OS while the visitor has not overridden it.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () => setPrefersDark(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  const resolved = resolveTheme(choice, prefersDark)

  useEffect(() => {
    applyTheme(choice)
  }, [choice, prefersDark])

  const setChoice = useCallback((next: ThemeChoice) => {
    setChoiceState(next)
    storeTheme(next)
    applyTheme(next)
  }, [])

  const toggle = useCallback(() => {
    // Toggling from 'system' resolves against what is on screen right now, so the
    // first click always produces a visible change.
    setChoice(resolveTheme(readStoredTheme()) === 'dark' ? 'light' : 'dark')
  }, [setChoice])

  const value = useMemo(
    () => ({ choice, resolved, setChoice, toggle }),
    [choice, resolved, setChoice, toggle],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext)
  if (!value) {
    // Rendering a header outside the provider (a unit test, a story) should not
    // crash: report the resolved system theme and make the toggle a no-op.
    return {
      choice: 'system',
      resolved: systemPrefersDark() ? 'dark' : 'light',
      setChoice: () => {},
      toggle: () => {},
    }
  }
  return value
}
