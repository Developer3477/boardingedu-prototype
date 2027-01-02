/**
 * Photograph URLs for school listings.
 *
 * Two sizes are generated for every image (`scripts/optimize-images.mjs`): 640
 * for a directory card, 1200 for a profile header. A card that used the 1200
 * file would download 11 × 150KB of pixels it draws at 320px wide.
 *
 * Paths are built from Vite's own base so the GitHub Pages mirror under
 * `/boardingedu-prototype/` resolves the same files as production at `/`.
 */
export type PhotoWidth = 640 | 1200

const PHOTO_DIR = 'images/schools'

export function photoUrl(stem: string, width: PhotoWidth): string {
  return `${import.meta.env.BASE_URL}${PHOTO_DIR}/${stem}-${width}.webp`
}

export function photoSrcSet(stem: string): string {
  return `${photoUrl(stem, 640)} 640w, ${photoUrl(stem, 1200)} 1200w`
}

/** Every generated photograph is 3:2 (1888×1248 resized), which is the ratio the UI reserves. */
export const PHOTO_RATIO = { width: 3, height: 2 } as const
