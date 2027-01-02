import { existsSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { SCHOOLS } from '@/data/schools'

/**
 * A photograph is the one part of a listing the type system cannot check: a
 * mistyped stem compiles cleanly, deploys, and shows a broken image on the card
 * — the most visible possible bug, on the most-read page.
 */
describe('school photographs', () => {
  const withPhotos = SCHOOLS.filter((school) => school.photo)

  it('has both generated sizes on disk for every listing that claims one', () => {
    for (const school of withPhotos) {
      const stem = school.photo?.stem ?? ''
      for (const width of [640, 1200]) {
        const file = path.join(process.cwd(), 'public', 'images', 'schools', `${stem}-${width}.webp`)
        expect(existsSync(file), `${file} is missing`).toBe(true)
      }
    }
  })

  it('names the stem after the slug, so nothing has to remember a mapping', () => {
    for (const school of withPhotos) {
      expect(school.photo?.stem).toBe(school.slug)
    }
  })

  it('says out loud that a fictional listing carries an illustrative picture', () => {
    for (const school of withPhotos) {
      // The prefix is the honesty rule from the type's docblock: while a listing
      // is fictional, its photograph is of "a place like this", not "this place".
      expect(school.photo?.alt.startsWith('Illustrative photograph')).toBe(true)
    }
  })

  it('describes the picture rather than repeating the school name', () => {
    for (const school of withPhotos) {
      const alt = school.photo?.alt ?? ''
      expect(alt.length).toBeGreaterThan(40)
      expect(alt).not.toContain(school.name)
    }
  })

  it('leaves at least one card on the motif fallback until its photograph exists', () => {
    // Sabarmati Global School's image hit the per-turn generation cap. The card
    // must render the motif plate rather than an empty box.
    expect(SCHOOLS.some((school) => school.photo === undefined)).toBe(true)
  })
})
