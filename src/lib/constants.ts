import { PRODUCT_NAME } from '@/lib/brand'

/**
 * Constants shared by the app.
 */

/**
 * Where the app is mounted, read from Vite's own `base` rather than hard-coded.
 * Vercel builds at `/`, GitHub Pages builds at `/boardingedu-prototype/`, and
 * both get the right value without a second place to keep in sync.
 * Always ends with a slash.
 */
function normaliseBase(value: string | undefined): string {
  if (!value) return '/'
  const withLeading = value.startsWith('/') ? value : `/${value}`
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`
}

export const BASE_PATH = normaliseBase(import.meta.env.BASE_URL)

/**
 * The product name, re-exported under the name the rest of the app already
 * used. One source: `src/lib/brand.ts`.
 */
export const SITE_NAME = PRODUCT_NAME

/**
 * About the *data*, not about the product. Every listing authored for this site
 * is fictional, and this sentence is what the interface repeats wherever one of
 * those listings appears. It comes off a listing only when that listing carries
 * a source URL and a verification date instead.
 */
export const SAMPLE_DATA_NOTICE =
  'The schools, fees and people shown here are fictional sample data, not real institutions.'

export const NON_AFFILIATION_NOTICE =
  'An independent project. Not affiliated with, endorsed by or connected to any school, school group or agency listed.'
