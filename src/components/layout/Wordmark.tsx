import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/brand/BrandMark'
import { PRODUCT_NAME_FIRST, PRODUCT_NAME_SECOND, PRODUCT_TAGLINE } from '@/lib/brand'
import { SITE_NAME } from '@/lib/constants'
import { cn } from '@/lib/utils'

/**
 * Mark + wordmark. The name is split in two colours because that split is the
 * identity: navy for the institution, forest for the schools themselves.
 *
 * The tagline is hidden below `lg` on purpose. At 13px with 0.14em tracking the
 * full name is already wider than the old wordmark, and the header has to hold
 * the nav and two buttons at 768px. Keeping the second line above `lg` means
 * the brand never causes a wrap or a horizontal scrollbar.
 */
export function Wordmark({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  return (
    <span className="logo-live inline-flex items-center gap-2.5">
      <BrandMark
        className={cn('size-8 shrink-0', tone === 'light' ? 'text-navy' : 'text-ivory')}
      />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-heading text-[0.8125rem] font-extrabold uppercase tracking-[0.14em] sm:text-[0.875rem]',
            tone === 'light' ? 'text-navy' : 'text-ivory',
          )}
        >
          {PRODUCT_NAME_FIRST}{' '}
          <span className={tone === 'light' ? 'text-forest' : 'text-gold'}>
            {PRODUCT_NAME_SECOND}
          </span>
        </span>
        <span
          className={cn(
            'eyebrow mt-1.5 hidden text-[0.5rem] tracking-[0.24em] lg:block',
            tone === 'light' ? 'text-gold-deep' : 'text-gold',
          )}
        >
          {PRODUCT_TAGLINE}
        </span>
      </span>
    </span>
  )
}

export function HomeWordmarkLink() {
  return (
    <Link
      to="/"
      className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4"
      aria-label={`${SITE_NAME} home`}
    >
      <Wordmark />
    </Link>
  )
}
