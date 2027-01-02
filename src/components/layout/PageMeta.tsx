import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { canonicalUrl, metaForPath, structuredDataFor } from '@/lib/seo'

/**
 * Keeps the document head in step with the route. The prerendered HTML already
 * carries these tags for crawlers and for the first paint; this hook makes the
 * same words true after a client-side navigation.
 */
function upsertMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.appendChild(element)
  }
  element.setAttribute('content', content)
}

function removeMeta(attribute: 'name' | 'property', key: string) {
  document.head.querySelector(`meta[${attribute}="${key}"]`)?.remove()
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.appendChild(link)
  }
  link.href = href
}

function upsertStructuredData(data: Record<string, unknown>) {
  const id = 'seo-structured-data'
  let script = document.getElementById(id) as HTMLScriptElement | null
  if (!script) {
    script = document.createElement('script')
    script.id = id
    script.type = 'application/ld+json'
    document.head.appendChild(script)
  }
  script.textContent = JSON.stringify(data)
}

export function PageMeta() {
  const { pathname } = useLocation()
  const meta = metaForPath(pathname)

  useEffect(() => {
    document.title = meta.title

    upsertMeta('name', 'description', meta.description)
    upsertCanonical(canonicalUrl(meta.path))

    upsertMeta('property', 'og:type', 'website')
    upsertMeta('property', 'og:title', meta.title)
    upsertMeta('property', 'og:description', meta.description)
    upsertMeta('property', 'og:url', canonicalUrl(meta.path))
    upsertMeta('name', 'twitter:card', 'summary')
    upsertMeta('name', 'twitter:title', meta.title)
    upsertMeta('name', 'twitter:description', meta.description)

    if (meta.noindex) {
      upsertMeta('name', 'robots', 'noindex')
    } else {
      removeMeta('name', 'robots')
    }

    upsertStructuredData(structuredDataFor(meta))

    // Serve the correct canonical host on the canonical domain, and keep the
    // Pages mirror out of the index even if someone links to it directly.
    const link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (link && window.location.hostname.endsWith('github.io')) {
      upsertMeta('name', 'robots', 'noindex')
    }
  }, [meta])

  return null
}
