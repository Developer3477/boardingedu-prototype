// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  THEME_ATTRIBUTE,
  THEME_KEY,
  applyTheme,
  readStoredTheme,
  resolveTheme,
  storeTheme,
} from '@/lib/theme'

afterEach(() => {
  document.documentElement.removeAttribute(THEME_ATTRIBUTE)
  document.documentElement.style.removeProperty('color-scheme')
})

describe('theme choice', () => {
  it('reads a stored choice, and treats anything else as "follow the system"', () => {
    const read = (value: string | null) => ({ getItem: () => value })
    expect(readStoredTheme(read('dark'))).toBe('dark')
    expect(readStoredTheme(read('light'))).toBe('light')
    expect(readStoredTheme(read('system'))).toBe('system')
    expect(readStoredTheme(read('chartreuse'))).toBe('system')
    expect(readStoredTheme(read(null))).toBe('system')
  })

  it('survives a storage that throws (private mode, blocked partition)', () => {
    const angry = {
      getItem: () => {
        throw new Error('blocked')
      },
    }
    expect(readStoredTheme(angry)).toBe('system')
    expect(() =>
      storeTheme('dark', {
        setItem: () => {
          throw new Error('quota')
        },
      }),
    ).not.toThrow()
  })

  it('resolves "system" against the operating system', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })

  it('writes the resolved theme, and color-scheme, onto the document', () => {
    applyTheme('dark')
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('dark')
    // Without this, the scrollbar and form controls stay light on a dark page.
    expect(document.documentElement.style.colorScheme).toBe('dark')

    applyTheme('light')
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('light')
    expect(document.documentElement.style.colorScheme).toBe('light')
  })

  it('stores the choice under the key the inline script reads', () => {
    let written: string | null = null
    storeTheme('dark', {
      setItem: (key, value) => {
        expect(key).toBe(THEME_KEY)
        written = value
      },
    })
    expect(written).toBe('dark')
  })
})

describe('the no-flash script in index.html', () => {
  // jsdom's import.meta.url is not a file URL, so the path comes from the cwd.
  const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8')

  it('reads the same storage key as src/lib/theme.ts', () => {
    // Two copies of one constant is exactly the kind of drift nobody notices
    // until a visitor's theme stops being remembered.
    expect(html).toContain(`localStorage.getItem('${THEME_KEY}')`)
  })

  it('sets the resolved theme before the module script runs', () => {
    const inlineScript = html.indexOf("localStorage.getItem('" + THEME_KEY + "')")
    const moduleScript = html.indexOf('src/main.tsx')
    expect(inlineScript).toBeGreaterThan(0)
    expect(moduleScript).toBeGreaterThan(0)
    expect(inlineScript).toBeLessThan(moduleScript)
  })
})
