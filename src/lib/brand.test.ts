import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  PRODUCT_NAME,
  PRODUCT_NAME_FIRST,
  PRODUCT_NAME_SECOND,
  PRODUCT_TAGLINE,
} from '@/lib/brand'
import { SITE_NAME } from '@/lib/constants'

/**
 * A rename is only finished when it cannot quietly come back. These tests are
 * the lock: if someone re-introduces the old name in a page, a title or a
 * comment, the suite fails and points at the file.
 *
 * The old name is assembled rather than written out, so that this file — the one
 * that searches for it — does not itself contain it.
 */
const LEGACY_NAME = `${'Boarding'}${'Edu'}`

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry)
    if (statSync(full).isDirectory()) return sourceFiles(full)
    return /\.(ts|tsx|css|html)$/.test(entry) ? [full] : []
  })
}

describe('brand', () => {
  it('is Global Boardings, with the agreed words', () => {
    expect(PRODUCT_NAME).toBe('Global Boardings')
    expect(`${PRODUCT_NAME_FIRST} ${PRODUCT_NAME_SECOND}`).toBe(PRODUCT_NAME)
    expect(PRODUCT_TAGLINE).toBe('Discover. Compare. Belong.')
  })

  it('is the single source of the site name used in titles and headers', () => {
    expect(SITE_NAME).toBe(PRODUCT_NAME)
  })

  it('leaves no trace of the old name anywhere in src', () => {
    const offenders = sourceFiles(path.join(process.cwd(), 'src')).filter((file) =>
      readFileSync(file, 'utf8').includes(LEGACY_NAME),
    )
    expect(offenders, `still mentions ${LEGACY_NAME}`).toEqual([])
  })

  it('keeps the old name out of the shipped HTML shell as well', () => {
    const html = readFileSync(path.join(process.cwd(), 'index.html'), 'utf8')
    expect(html).not.toContain(LEGACY_NAME)
    expect(html).toContain(PRODUCT_NAME)
  })
})
