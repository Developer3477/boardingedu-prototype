/**
 * The product identity, in one place.
 *
 * Everything a visitor can read is derived from this file. Infrastructure
 * identifiers are deliberately *not* derived from it and were not renamed with
 * the brand: the repository name, the Vercel hostname, the Supabase project
 * ref, the `VITE_*` variable names and the deploy base path are addresses, not
 * names. Renaming them would break canonical URLs, auth redirects and the
 * GitHub Pages mirror without changing a single thing a visitor sees.
 */

/** The product name as it is written in prose and in `<title>` tags. */
export const PRODUCT_NAME = 'Global Boardings'

/** The first half of the wordmark, set in navy. */
export const PRODUCT_NAME_FIRST = 'Global'

/** The second half of the wordmark, set in forest green. */
export const PRODUCT_NAME_SECOND = 'Boardings'

/** The positioning line. Sentence case here; the wordmark sets it uppercase. */
export const PRODUCT_TAGLINE = 'Discover. Compare. Belong.'

/** Accessible name for the mark when it is not decorative. */
export const BRAND_MARK_LABEL = `${PRODUCT_NAME} mark`
