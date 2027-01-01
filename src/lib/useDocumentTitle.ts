import { useEffect } from 'react'
import { SITE_NAME } from '@/lib/constants'

/** Sets the document title per page. Good for tabs, bookmarks and screen readers. */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE_NAME}` : SITE_NAME
  }, [title])
}
