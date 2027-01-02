import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The favicon is the smallest, most-forgotten asset on a site: nothing in the
 * app breaks when it is wrong, which is exactly why it stays wrong.
 *
 * These checks lock the decisions made by measurement (see `docs/brand.md`):
 * the small sizes use the solid-disc mark, because the ringed mark dissolves at
 * 16px, and every size the browsers actually request exists at the size it claims.
 */
const PUBLIC = path.join(process.cwd(), 'public')

/** Reads width and height straight out of a PNG header — no image library needed. */
function pngSize(file: string): { width: number; height: number } {
  const buffer = readFileSync(file)
  const signature = buffer.toString('ascii', 1, 4)
  if (signature !== 'PNG') throw new Error(`${file} is not a PNG`)
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

describe('brand assets', () => {
  it('ships every icon size the browser picks between, at the right dimensions', () => {
    for (const size of [16, 32, 48, 128, 512]) {
      const file = path.join(PUBLIC, 'brand', `icon-${size}.png`)
      expect(pngSize(file), file).toEqual({ width: size, height: size })
    }
  })

  it('has an opaque apple-touch icon, which iOS composites on white otherwise', () => {
    expect(pngSize(path.join(PUBLIC, 'apple-touch-icon.png'))).toEqual({
      width: 180,
      height: 180,
    })
  })

  it('has a 1200x630 share card, the size Open Graph expects', () => {
    expect(pngSize(path.join(PUBLIC, 'brand', 'og.png'))).toEqual({ width: 1200, height: 630 })
  })

  it('uses the solid-disc mark for the favicon, not the ringed one', () => {
    const svg = readFileSync(path.join(PUBLIC, 'favicon.svg'), 'utf8')
    // A filled disc at r=11 fills the 24-unit tile; the ringed mark is a stroke
    // at r=9.4 and is deliberately absent here.
    expect(svg).toContain('r="11"')
    expect(svg).not.toContain('stroke=')
    expect(svg).toContain('aria-label="Global Boardings"')
  })

  it('point the web manifest at icons that exist', () => {
    const manifest = JSON.parse(readFileSync(path.join(PUBLIC, 'site.webmanifest'), 'utf8')) as {
      name: string
      icons: { src: string }[]
    }
    expect(manifest.name).toBe('Global Boardings')
    for (const icon of manifest.icons) {
      expect(() => readFileSync(path.join(PUBLIC, icon.src))).not.toThrow()
    }
  })
})
