import type { School } from '@/types/school'

/**
 * School "plates": full-bleed geometric illustrations used on cards, profile
 * headers and the compare table.
 *
 * Rules this file follows, because the previous version looked like a broken
 * image: every variant paints an opaque background that covers the whole panel,
 * shapes deliberately bleed past the edges, and nothing depends on a stroke that
 * could disappear at small sizes. Drawn with the brand palette only.
 *
 * The viewBox is 320x100 and the plate is drawn to bleed past every edge, then
 * scaled with `xMidYMid slice`: it always fills the panel, nothing is ever
 * letterboxed, and shapes are never stretched out of proportion. Because a card
 * panel is wide (~3.8:1) and a profile header is squarer (~2.4:1), everything
 * that matters is kept inside x 45–275 and y 10–90 so no crop can cut it in half.
 */

const PALETTE = {
  navy: '#142B45',
  navyDeep: '#0D1C2E',
  navySoft: '#1D3B5C',
  forest: '#1E6653',
  forestDeep: '#174F41',
  ivory: '#F8F7F2',
  ivoryDeep: '#F1EFE6',
  gold: '#C49B58',
} as const

export type MotifTone = 'light' | 'dark'

/* ------------------------------------------------------------------ *
 * Variant 0 — colonnade of arches, sun behind
 * ------------------------------------------------------------------ */
function Arches() {
  return (
    <>
      <rect width="320" height="100" fill={PALETTE.navy} />
      <circle cx="236" cy="24" r="13" fill={PALETTE.gold} opacity="0.9" />
      {[-8, 56, 120, 184, 248].map((x, index) => (
        <path
          key={x}
          d={`M${x} 100 V56 A28 28 0 0 1 ${x + 56} 56 V100 Z`}
          fill={index % 2 === 0 ? PALETTE.forest : PALETTE.forestDeep}
        />
      ))}
      <rect y="94" width="320" height="2" fill={PALETTE.ivory} opacity="0.3" />
      <rect y="98" width="320" height="2" fill={PALETTE.gold} opacity="0.55" />
    </>
  )
}

/* ------------------------------------------------------------------ *
 * Variant 1 — jaali lattice with gold inlay
 * ------------------------------------------------------------------ */
function Lattice() {
  const lines: number[] = []
  for (let offset = -100; offset <= 320; offset += 26) lines.push(offset)

  return (
    <>
      <rect width="320" height="100" fill={PALETTE.forest} />
      {lines.map((offset) => (
        <g key={offset} stroke={PALETTE.ivory} strokeWidth="1.1" opacity="0.22">
          <line x1={offset} y1="0" x2={offset + 100} y2="100" />
          <line x1={offset} y1="100" x2={offset + 100} y2="0" />
        </g>
      ))}
      <g fill={PALETTE.gold} opacity="0.92">
        <polygon points="64,18 78,32 64,46 50,32" />
        <polygon points="196,52 212,68 196,84 180,68" />
        <polygon points="276,14 288,26 276,38 264,26" />
      </g>
      <g fill={PALETTE.ivory} opacity="0.5">
        <circle cx="134" cy="16" r="3" />
        <circle cx="240" cy="86" r="3" />
        <circle cx="20" cy="76" r="3" />
      </g>
      <rect y="97" width="320" height="3" fill={PALETTE.navyDeep} opacity="0.55" />
    </>
  )
}

/* ------------------------------------------------------------------ *
 * Variant 2 — terraced hillside, gold edges
 * ------------------------------------------------------------------ */
function Terraces() {
  return (
    <>
      <rect width="320" height="100" fill={PALETTE.navy} />
      <circle cx="44" cy="26" r="12" fill={PALETTE.gold} opacity="0.9" />
      <rect x="-10" y="62" width="140" height="48" fill={PALETTE.forestDeep} />
      <rect x="104" y="42" width="120" height="68" fill={PALETTE.forest} />
      <rect x="196" y="22" width="140" height="88" fill={PALETTE.forestDeep} />
      <g fill={PALETTE.gold} opacity="0.8">
        <rect x="-10" y="62" width="140" height="2" />
        <rect x="104" y="42" width="120" height="2" />
        <rect x="196" y="22" width="140" height="2" />
      </g>
      <rect y="96" width="320" height="4" fill={PALETTE.navyDeep} opacity="0.6" />
    </>
  )
}

/* ------------------------------------------------------------------ *
 * Variant 3 — hill lake with moon
 * ------------------------------------------------------------------ */
function Lake() {
  return (
    <>
      <rect width="320" height="100" fill={PALETTE.navy} />
      <circle cx="58" cy="26" r="11" fill={PALETTE.gold} opacity="0.9" />
      <path
        d="M0 66 Q56 26 124 58 Q176 80 224 54 Q272 30 320 60 V100 H0 Z"
        fill={PALETTE.forest}
      />
      <path d="M0 84 Q72 58 150 80 Q226 100 320 76 V100 H0 Z" fill={PALETTE.forestDeep} />
      <g stroke={PALETTE.ivory} strokeWidth="1.4" opacity="0.32">
        <line x1="14" y1="92" x2="96" y2="92" />
        <line x1="196" y1="90" x2="306" y2="90" />
      </g>
      <rect y="97" width="320" height="3" fill={PALETTE.gold} opacity="0.5" />
    </>
  )
}

/* ------------------------------------------------------------------ *
 * Variant 4 — layered river bands
 * ------------------------------------------------------------------ */
function River() {
  return (
    <>
      <rect width="320" height="100" fill={PALETTE.forestDeep} />
      <circle cx="238" cy="20" r="11" fill={PALETTE.gold} opacity="0.9" />
      <path
        d="M0 44 C40 28 80 60 120 44 C160 28 200 60 240 44 C280 28 320 60 320 44 V100 H0 Z"
        fill={PALETTE.forest}
      />
      <path
        d="M0 64 C40 48 80 80 120 64 C160 48 200 80 240 64 C280 48 320 80 320 64 V100 H0 Z"
        fill={PALETTE.navyDeep}
        opacity="0.55"
      />
      <path
        d="M0 82 C40 66 80 98 120 82 C160 66 200 98 240 82 C280 66 320 98 320 82 V100 H0 Z"
        fill={PALETTE.navy}
      />
      <rect y="97" width="320" height="3" fill={PALETTE.ivory} opacity="0.35" />
    </>
  )
}

const VARIANTS = [Arches, Lattice, Terraces, Lake, River] as const

export function Motif({
  index,
  className,
}: {
  index: School['motif']
  className?: string
}) {
  const Variant = VARIANTS[index] ?? Arches

  return (
    <svg
      viewBox="0 0 320 100"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ display: 'block', width: '100%', height: '100%' }}
    >
      <Variant />
    </svg>
  )
}
