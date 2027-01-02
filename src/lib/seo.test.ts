import { describe, expect, it } from 'vitest'
import { SCHOOLS } from '@/data/schools'
import { canonicalUrl, headTags, metaForPath, normalisePath, SITE_ORIGIN } from '@/lib/seo'

describe('metaForPath', () => {
  it('gives the home page its own title and description', () => {
    const meta = metaForPath('/')
    expect(meta.title).toMatch(/BoardingEdu One/)
    expect(meta.description.length).toBeGreaterThan(60)
    expect(meta.noindex).toBe(false)
  })

  it('names the school on a profile page', () => {
    const school = SCHOOLS[0]!
    const meta = metaForPath(`/schools/${school.slug}`)
    expect(meta.title).toContain(school.name)
    expect(meta.description).toContain(school.city)
    expect(meta.noindex).toBe(false)
  })

  it('treats a school that does not exist as a missing page', () => {
    expect(metaForPath('/schools/no-such-school').noindex).toBe(true)
  })

  it('keeps account and app pages out of the index', () => {
    for (const path of ['/signin', '/signup', '/reset-password', '/app', '/app/parent']) {
      expect(metaForPath(path).noindex, path).toBe(true)
    }
  })

  it('gives every public route a distinct title and description', () => {
    const paths = [
      '/',
      '/schools',
      ...SCHOOLS.map((school) => `/schools/${school.slug}`),
      '/quiz',
      '/compare',
      '/about',
    ]
    const titles = paths.map((path) => metaForPath(path).title)
    const descriptions = paths.map((path) => metaForPath(path).description)

    expect(new Set(titles).size).toBe(paths.length)
    expect(new Set(descriptions).size).toBe(paths.length)
    for (const description of descriptions) {
      expect(description.length).toBeLessThan(320) // search engines truncate around here
      expect(description).not.toMatch(/lorem|TODO/i)
    }
  })

  it('never claims a rating or a review anywhere in the copy', () => {
    const paths = ['/', '/schools', '/quiz', '/compare', '/about', ...SCHOOLS.map((s) => `/schools/${s.slug}`)]
    for (const path of paths) {
      const { title, description } = metaForPath(path)
      // Saying "no ratings" is fine; claiming one is not.
      expect(`${title} ${description}`).not.toMatch(
        /\d(\.\d)?\s*(\/|out of)\s*5|rated \d|top-ranked|#1 (school|boarding)|best school in|student reviews|verified reviews/i,
      )
    }
  })
})

describe('normalisePath', () => {
  it('strips the deploy base and trailing slashes', () => {
    const base = '/boardingedu-prototype/'
    expect(normalisePath('/boardingedu-prototype/', base)).toBe('/')
    expect(normalisePath('/boardingedu-prototype/schools/', base)).toBe('/schools')
    expect(normalisePath('/boardingedu-prototype/schools/x', base)).toBe('/schools/x')
  })

  it('works at a domain root, where there is no base to strip', () => {
    expect(normalisePath('/schools?board=IB', '/')).toBe('/schools')
    expect(normalisePath('/schools/', '/')).toBe('/schools')
    expect(normalisePath('/', '/')).toBe('/')
    expect(normalisePath('', '/')).toBe('/')
  })
})

describe('canonical URLs', () => {
  it('does not repeat the deploy base', () => {
    expect(canonicalUrl('/schools')).toBe(`${SITE_ORIGIN}/schools`)
    expect(canonicalUrl('/')).toBe(`${SITE_ORIGIN}/`)
    expect(canonicalUrl('/schools')).not.toMatch(/boardingedu-prototype\/boardingedu-prototype/)
  })
})

describe('headTags', () => {
  it('writes title, description, canonical, social tags and structured data', () => {
    const tags = headTags(metaForPath('/compare'))
    expect(tags).toContain('<title>')
    expect(tags).toContain('name="description"')
    expect(tags).toContain('rel="canonical"')
    expect(tags).toContain('property="og:title"')
    expect(tags).toContain('name="twitter:card"')
    expect(tags).toContain('application/ld+json')
    expect(tags).toContain('"@type":"WebSite"')
    expect(tags).not.toContain('"@type":"School"')
  })

  it('marks private pages noindex', () => {
    expect(headTags(metaForPath('/app'))).toContain('name="robots" content="noindex"')
    expect(headTags(metaForPath('/'))).not.toContain('noindex')
  })

  it('escapes quotes so a school name cannot break the tag', () => {
    const tags = headTags({
      title: 'A "quoted" school',
      description: 'Says "hello" & goodbye',
      path: '/schools/x',
      noindex: false,
    })
    expect(tags).toContain('&quot;quoted&quot;')
    expect(tags).toContain('&amp;')
  })
})
