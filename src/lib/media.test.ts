import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { SCHOOLS } from '@/data/schools'
import { PHOTO_RATIO, photoSrcSet, photoUrl } from '@/lib/media'

/**
 * "The images are unavailable" is a bug you can only catch by looking at the
 * files, not by looking at the JSX. Every stem the dataset names must exist on
 * disk in both generated sizes, be a non-trivial WebP, and resolve under the
 * deploy base — otherwise the plate is a 404 that nobody noticed in review.
 */
const PHOTO_DIR = path.join(process.cwd(), 'public', 'images', 'schools')
const SIZE_OF_BYTES = 5_000

/** Minimal WebP header reader: RIFF/WEBP plus the canvas dimensions. */
function webpSize(file: string): { width: number; height: number } | null {
  const buffer = readFileSync(file).subarray(0, 30)
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') {
    return null
  }
  const format = buffer.toString('ascii', 12, 16)
  if (format === 'VP8X') {
    return {
      width: buffer.readUIntLE(24, 3) + 1,
      height: buffer.readUIntLE(27, 3) + 1,
    }
  }
  if (format === 'VP8 ') {
    // Lossy keyframe: 14-bit width and height after the 3-byte start code.
    return {
      width: buffer.readUInt16LE(26) & 0x3fff,
      height: buffer.readUInt16LE(28) & 0x3fff,
    }
  }
  if (format === 'VP8L') {
    const bits = buffer.readUIntLE(21, 4)
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
  }
  return null
}

describe('school photographs', () => {
  const withPhotos = SCHOOLS.filter((school) => school.photo)

  it('has at least one listing with a photograph, so this is not vacuous', () => {
    expect(withPhotos.length).toBeGreaterThan(0)
  })

  it('has both generated sizes on disk for every photograph the dataset names', () => {
    for (const school of withPhotos) {
      for (const width of [640, 1200] as const) {
        const file = path.join(PHOTO_DIR, `${school.photo!.stem}-${width}.webp`)
        expect(existsSync(file), file).toBe(true)
        expect(statSync(file).size, file).toBeGreaterThan(SIZE_OF_BYTES)
      }
    }
  })

  it('declares a 3:2 ratio that the generated files actually have', () => {
    for (const school of withPhotos) {
      const size = webpSize(path.join(PHOTO_DIR, `${school.photo!.stem}-640.webp`))
      expect(size, school.slug).not.toBeNull()
      const ratio = size!.width / size!.height
      const expected = PHOTO_RATIO.width / PHOTO_RATIO.height
      expect(Math.abs(ratio - expected), school.slug).toBeLessThan(0.05)
    }
  })

  it('has no orphaned files: every generated image belongs to a listing', () => {
    const stems = new Set(withPhotos.map((school) => school.photo!.stem))
    const files = readdirSync(PHOTO_DIR).filter((file) => file.endsWith('.webp'))
    for (const file of files) {
      const stem = file.replace(/-(640|1200)\.webp$/, '')
      expect(stems.has(stem), file).toBe(true)
    }
    expect(files.length).toBe(withPhotos.length * 2)
  })

  it('builds both URLs under the deploy base, never from the origin', () => {
    const stem = withPhotos[0]!.photo!.stem
    for (const url of [photoUrl(stem, 640), photoUrl(stem, 1200)]) {
      expect(url.startsWith(import.meta.env.BASE_URL)).toBe(true)
      expect(url).toContain(`/images/schools/${stem}-`)
      expect(url).not.toMatch(/^https?:/)
    }
    expect(photoSrcSet(stem)).toContain('640w')
    expect(photoSrcSet(stem)).toContain('1200w')
  })
})
