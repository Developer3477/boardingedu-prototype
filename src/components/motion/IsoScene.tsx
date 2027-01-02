import type { CSSProperties } from 'react'
import { useMotionEnabled } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { useInView } from './useInView'

/**
 * Isometric animation, effect 19: a campus that builds itself out of flat tiles.
 *
 * Isometric is a projection, not a library: 2:1 diamonds drawn as SVG paths with
 * a top face, a left face and a right face. Each tile lands on its own delay in
 * reading order — ground, then buildings, then trees — which is what makes it
 * feel assembled rather than revealed.
 *
 * The whole drawing also breathes: a slow float on the wrapper, never per tile,
 * so the browser moves one layer instead of twenty.
 */
const TILES = [
  // x, y, w, h, kind, label
  { x: 20, y: 96, w: 120, h: 60, tone: 'ground' },
  { x: 150, y: 76, w: 84, h: 42, tone: 'ground' },
  { x: 90, y: 60, w: 52, h: 26, tone: 'building' },
  { x: 44, y: 40, w: 34, h: 17, tone: 'building' },
  { x: 168, y: 30, w: 26, h: 13, tone: 'building' },
  { x: 236, y: 66, w: 30, h: 15, tone: 'tree' },
  { x: 118, y: 118, w: 26, h: 13, tone: 'tree' },
] as const

const TONES = {
  ground: { top: '#1e6653', left: '#174f41', right: '#123c31' },
  building: { top: '#c49b58', left: '#a37f43', right: '#8a6a33' },
  tree: { top: '#0e7c86', left: '#0b6169', right: '#084a50' },
} as const

/** A 2:1 isometric diamond with extruded sides of `depth`. */
function tilePaths(x: number, y: number, w: number, h: number, depth: number) {
  const top = `${x},${y + h / 2} ${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h}`
  const left = `M${x} ${y + h / 2} L${x + w / 2} ${y + h} L${x + w / 2} ${y + h + depth} L${x} ${y + h / 2 + depth} Z`
  const right = `M${x + w} ${y + h / 2} L${x + w / 2} ${y + h} L${x + w / 2} ${y + h + depth} L${x + w} ${y + h / 2 + depth} Z`
  return { top, left, right }
}

export function IsoScene({ className }: { className?: string }) {
  const motionEnabled = useMotionEnabled()
  const { ref, inView } = useInView<HTMLDivElement>()
  const drawn = !motionEnabled || inView

  return (
    <div ref={ref} aria-hidden="true" className={cn('pointer-events-none', className)}>
      <svg viewBox="0 0 300 190" className="h-full w-full" fill="none">
        {TILES.map((tile, index) => {
          const depth = tile.tone === 'ground' ? 6 : 14
          const paths = tilePaths(tile.x, tile.y, tile.w, tile.h, depth)
          const tone = TONES[tile.tone]
          return (
            <g
              key={`${tile.x}-${tile.y}-${tile.tone}`}
              className="iso-tile"
              data-drawn={drawn ? 'true' : 'false'}
              style={{ '--iso-delay': `${index * 90}ms` } as CSSProperties}
            >
              <polygon points={paths.top} fill={tone.top} fillOpacity={0.92} />
              <path d={paths.left} fill={tone.left} fillOpacity={0.92} />
              <path d={paths.right} fill={tone.right} fillOpacity={0.92} />
            </g>
          )
        })}
      </svg>
    </div>
  )
}
