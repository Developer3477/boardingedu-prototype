import { Link } from 'react-router-dom'
import { SITE_NAME } from '@/lib/constants'
import { cn } from '@/lib/utils'

/** Monogram + wordmark. The gold hairline is the only gold in the header. */
export function Wordmark({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={cn(
          'flex size-9 flex-col items-center justify-center rounded-sm',
          tone === 'light' ? 'bg-navy' : 'bg-ivory',
        )}
        aria-hidden="true"
      >
        <span
          className={cn(
            'font-heading text-[1.0625rem] font-extrabold leading-none',
            tone === 'light' ? 'text-ivory' : 'text-navy',
          )}
        >
          B
        </span>
        <span className={cn('mt-[3px] h-0.5 w-4', tone === 'light' ? 'bg-gold' : 'bg-gold-deep')} />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-heading text-[1.0625rem] font-extrabold tracking-[-0.01em]',
            tone === 'light' ? 'text-navy' : 'text-ivory',
          )}
        >
          BoardingEdu
        </span>
        <span
          className={cn(
            'eyebrow mt-1 text-[0.5625rem] tracking-[0.22em]',
            tone === 'light' ? 'text-gold-deep' : 'text-gold',
          )}
        >
          One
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
