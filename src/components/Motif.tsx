import { cn } from '@/lib/utils'
import type { School } from '@/types/school'

/**
 * Abstract line motifs instead of photographs.
 * The prototype has no licensed photography and inventing school "campus photos"
 * would misrepresent the demo data, so each school gets a drawn motif instead.
 */
function MotifPaths({ index }: { index: School['motif'] }) {
  switch (index) {
    case 0:
      return (
        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M${-20 + i * 46} 130 V86 a23 23 0 0 1 46 0 V130`} />
          ))}
        </g>
      )
    case 1:
      return (
        <g>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <path key={i} d={`M${i * 34 - 20} 130 L${i * 34 + 22} 20`} />
          ))}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <path key={`b${i}`} d={`M${i * 34 + 8} 130 L${i * 34 - 34} 20`} />
          ))}
        </g>
      )
    case 2:
      return (
        <g>
          {[0, 1, 2, 3].map((i) => (
            <path
              key={i}
              d={`M${10 + i * 30} 130 V${100 - i * 24} H${110 - i * 6} V130`}
            />
          ))}
        </g>
      )
    case 3:
      return (
        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M${-30 + i * 10} ${118 - i * 16} Q80 ${10 + i * 12} ${190 - i * 10} ${118 - i * 16}`} />
          ))}
        </g>
      )
    case 4:
      return (
        <g>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path
              key={i}
              d={`M-10 ${30 + i * 18} q30 -14 60 0 t60 0 t60 0 t60 0`}
            />
          ))}
        </g>
      )
  }
}

export function Motif({
  index,
  className,
  tone = 'light',
}: {
  index: School['motif']
  className?: string
  tone?: 'light' | 'dark'
}) {
  return (
    <svg
      viewBox="0 0 200 130"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMax slice"
      className={cn('h-full w-full', className)}
    >
      <g
        fill="none"
        strokeWidth={1.25}
        vectorEffect="non-scaling-stroke"
        className={tone === 'dark' ? 'stroke-gold/70' : 'stroke-forest/35'}
      >
        <MotifPaths index={index} />
      </g>
    </svg>
  )
}
