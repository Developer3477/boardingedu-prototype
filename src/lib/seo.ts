import { BASE_PATH, SITE_NAME } from '@/lib/constants'
import { SCHOOLS } from '@/data/schools'
import { formatClassRange, formatFeeRange } from '@/lib/format'

/**
 * One description of every route, used twice: the running app writes it into
 * the document head, and the prerender script writes the same words into the
 * static HTML file. Because both read this file, the crawler and the visitor
 * never see different titles.
 *
 * Canonical URLs point at the canonical host (Vercel). The GitHub Pages mirror
 * is built with a noindex tag, so the two never compete.
 */

const DEFAULT_ORIGIN = 'https://boardingedu-prototype.vercel.app'

export const SITE_ORIGIN = (
  (import.meta.env.VITE_SITE_ORIGIN as string | undefined)?.trim() || DEFAULT_ORIGIN
).replace(/\/+$/, '')

export interface PageMeta {
  title: string
  description: string
  /** Path without the deploy base, always starting with '/'. */
  path: string
  /** App and account pages stay out of search results. */
  noindex: boolean
}

/** Strips the deploy base and any trailing slash: '/boardingedu-prototype/x/' -> '/x'. */
export function normalisePath(pathname: string, base: string = BASE_PATH): string {
  let path = pathname || '/'
  if (base !== '/' && path.startsWith(base)) path = `/${path.slice(base.length)}`
  const [withoutQuery] = path.split(/[?#]/)
  const trimmed = (withoutQuery ?? '/').replace(/\/+$/, '')
  return trimmed === '' ? '/' : trimmed
}

/**
 * SITE_ORIGIN may include a sub-path (e.g. https://user.github.io/repo), so the
 * deploy base is never appended here — that would produce /repo/repo/schools.
 */
export function canonicalUrl(path: string): string {
  return `${SITE_ORIGIN}${path === '/' ? '/' : path}`
}

const PRIVATE_PREFIXES = ['/app', '/signin', '/signup', '/forgot-password', '/reset-password']

export function metaForPath(pathname: string): PageMeta {
  const path = normalisePath(pathname)

  if (path === '/') {
    return {
      title: `${SITE_NAME} — find a boarding school with fewer guesses`,
      description:
        'Search and compare boarding schools on facts a family can check — fees, boards, class sizes, boarding type — then send one enquiry. A working prototype with clearly labelled demo data.',
      path,
      noindex: false,
    }
  }

  if (path === '/schools') {
    return {
      title: `Browse boarding schools — ${SITE_NAME}`,
      description:
        'Filter fictional demo schools by board, boarding type, fees, state and gender. Every listing is labelled demo data and links to its full profile.',
      path,
      noindex: false,
    }
  }

  if (path.startsWith('/schools/')) {
    const slug = path.slice('/schools/'.length)
    const school = SCHOOLS.find((item) => item.slug === slug)
    if (school) {
      const fees = formatFeeRange(school.annualFeeMin, school.annualFeeMax)
      return {
        title: `${school.name}, ${school.city} — ${SITE_NAME}`,
        description: `${school.name} in ${school.city}, ${school.state}: ${school.boardingType}, ${
          school.boards.join(' and ')
        }, classes ${formatClassRange(school.gradesFrom, school.gradesTo)}, annual fees ${fees}. Demo data, not a real school.`,
        path,
        noindex: false,
      }
    }
  }

  if (path === '/quiz') {
    return {
      title: `Find my school — ${SITE_NAME}`,
      description:
        'Answer five questions and see every demo school scored against your answers, with the arithmetic shown. No ratings, no sponsored placement, and the answers stay in the URL rather than an account.',
      path,
      noindex: false,
    }
  }

  if (path === '/compare') {
    return {
      title: `Compare boarding schools — ${SITE_NAME}`,
      description:
        'Put up to three demo schools side by side on fees, boards, class sizes, languages, scholarships and location. Comparison is saved in your browser, not an account.',
      path,
      noindex: false,
    }
  }

  if (path === '/about') {
    return {
      title: `About this prototype — ${SITE_NAME}`,
      description:
        'What this interview prototype is, what it deliberately does not claim, how the demo data was written, and which parts of the real admissions workflow it models.',
      path,
      noindex: false,
    }
  }

  if (path.startsWith('/enquiry/')) {
    const slug = path.slice('/enquiry/'.length)
    const school = SCHOOLS.find((item) => item.slug === slug)
    return {
      title: school ? `Enquire about ${school.name} — ${SITE_NAME}` : `Enquiry — ${SITE_NAME}`,
      description:
        'Send one enquiry without creating an account first. Your details go to that school only, and the demo shows exactly what each side can see.',
      path,
      noindex: false,
    }
  }

  if (PRIVATE_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
    return {
      title: `${SITE_NAME} — account`,
      description: 'Sign-in and dashboard pages for the BoardingEdu One prototype.',
      path,
      noindex: true,
    }
  }

  return {
    title: `Page not found — ${SITE_NAME}`,
    description: 'That page is not part of this prototype.',
    path,
    noindex: true,
  }
}

/**
 * Structured data stays deliberately minimal: one WebSite record for the
 * prototype itself. There is no school markup, because these schools are
 * fictional — publishing an EducationalOrganization record for them would put
 * invented institutions into search indexes.
 */
export function structuredDataFor(meta: PageMeta): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: canonicalUrl('/'),
    description: 'A boarding-school discovery and admissions prototype. Demo data only.',
    inLanguage: 'en-IN',
    isAccessibleForFree: true,
    ...(meta.path === '/' ? {} : {}),
  }
}

/** The same head tags the app writes at runtime, as strings for the prerenderer. */
export function headTags(meta: PageMeta): string {
  const url = canonicalUrl(meta.path)
  const escape = (value: string) =>
    value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

  const tags = [
    `<title>${escape(meta.title)}</title>`,
    `<meta name="description" content="${escape(meta.description)}" />`,
    `<link rel="canonical" href="${escape(url)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${escape(SITE_NAME)}" />`,
    `<meta property="og:title" content="${escape(meta.title)}" />`,
    `<meta property="og:description" content="${escape(meta.description)}" />`,
    `<meta property="og:url" content="${escape(url)}" />`,
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${escape(meta.title)}" />`,
    `<meta name="twitter:description" content="${escape(meta.description)}" />`,
  ]

  if (meta.noindex) tags.push('<meta name="robots" content="noindex" />')

  tags.push(
    `<script type="application/ld+json">${JSON.stringify(structuredDataFor(meta)).replace(
      /</g,
      '\\u003c',
    )}</script>`,
  )

  return tags.join('\n    ')
}
