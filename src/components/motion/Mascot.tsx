import { cn } from '@/lib/utils'

/**
 * Character animation, effect 13: a small mark that blinks, breathes and waves.
 *
 * It exists on exactly two surfaces — the 404 and an empty comparison table —
 * where a person has hit a wall and a friendly thing that looks back is worth
 * more than another paragraph. Every part is transform or opacity, the loop is
 * slow enough to be ambient rather than distracting, and with motion off it is
 * simply a still drawing of a face.
 */
export function Mascot({ className, mood = 'curious' }: { className?: string; mood?: 'curious' | 'wave' }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={cn('mascot size-24', className)}
      fill="none"
      aria-hidden="true"
    >
      {/* body */}
      <circle cx="60" cy="62" r="34" fill="var(--color-forest)" fillOpacity="0.14" />
      <circle cx="60" cy="62" r="34" stroke="var(--color-forest)" strokeWidth="1.6" />
      {/* eyes: the lids are the animation */}
      <g className="mascot-eye">
        <circle cx="49" cy="56" r="3.6" fill="var(--color-navy)" />
        <circle cx="71" cy="56" r="3.6" fill="var(--color-navy)" />
      </g>
      <path
        className="mascot-mouth"
        d={mood === 'wave' ? 'M50 72 Q60 80 70 72' : 'M52 73 Q60 78 68 73'}
        stroke="var(--color-navy)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* arm: waves only in the 'wave' mood */}
      <g className={cn('mascot-arm', mood === 'wave' && 'mascot-arm-wave')}>
        <path
          d="M92 66 C99 60, 101 52, 98 46"
          stroke="var(--color-gold)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="98" cy="45" r="3" fill="var(--color-gold)" />
      </g>
      {/* orbit: a slow gold tick, the primary school clock */}
      <circle
        className="mascot-orbit"
        cx="60"
        cy="62"
        r="42"
        stroke="var(--color-gold)"
        strokeWidth="1"
        strokeDasharray="4 10"
        strokeOpacity="0.8"
      />
    </svg>
  )
}
