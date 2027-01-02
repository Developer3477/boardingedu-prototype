import { useState } from 'react'
import { Motif } from '@/components/Motif'
import { photoSrcSet, photoUrl, type PhotoWidth } from '@/lib/media'
import { cn } from '@/lib/utils'
import type { School } from '@/types/school'

/**
 * A school's plate: its photograph if there is one, and the drawn motif if there
 * is not — or if the file fails to load.
 *
 * Two failures used to be visible to a visitor: a listing without a photograph
 * showed nothing, and a photograph that 404'd showed the browser's broken-image
 * icon. Neither is acceptable on a page that is asking somebody to judge a
 * school from it, so the fallback is part of this component rather than a
 * decision each call site makes again.
 *
 * The box always reserves its space: the widths and heights below are the real
 * pixel sizes of the two generated files (640×423 and 1200×793), so nothing
 * reflows while an image arrives, and the motif fills the same box exactly.
 */
export function SchoolPlate({
  school,
  width = 640,
  sizes = '(min-width: 1024px) 40vw, 92vw',
  className,
  eager = false,
}: {
  school: School
  width?: PhotoWidth
  sizes?: string
  className?: string
  /** Above the fold only; everything else stays lazy. */
  eager?: boolean
}) {
  const [failed, setFailed] = useState(false)

  if (!school.photo || failed) {
    return <Motif index={school.motif} className={cn('h-full w-full', className)} />
  }

  return (
    <img
      src={photoUrl(school.photo.stem, width)}
      srcSet={photoSrcSet(school.photo.stem)}
      sizes={sizes}
      width={width}
      height={width === 640 ? 423 : 793}
      alt={school.photo.alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
      className={cn('h-full w-full object-cover', className)}
    />
  )
}
