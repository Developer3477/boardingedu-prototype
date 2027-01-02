import { motion } from 'motion/react'
import { Fragment } from 'react'
import { useMotionEnabled } from '@/lib/motion'
import { cn } from '@/lib/utils'

export type HeadlinePart = {
  text: string
  className?: string
  /** Render this run in italic at a heavier weight — the typographic accent. */
  accent?: boolean
}

/**
 * Expressive typography, effect 4 of the motion brief.
 *
 * Each word masks up from its own baseline with a slight rotation and a
 * leftover skew, so the line lands like it was set by hand rather than faded in
 * as a block. The accessible name is built from the parts joined by a single
 * space, the same trick `SplitHeading` uses and for the same reason: an
 * `aria-label` on the heading plus a nested word-per-span DOM is what screen
 * readers need to hear one sentence, not twelve fragments.
 *
 * The words are real text nodes and the mask is `overflow: hidden` on a sibling
 * box, so the space between words stays outside the mask and survives the clip.
 */
export function KineticHeadline({
  parts,
  as = 'h1',
  className,
  delay = 0,
  stagger = 0.055,
  accentClassName,
  id,
}: {
  parts: HeadlinePart[]
  as?: 'h1' | 'h2' | 'h3'
  className?: string
  delay?: number
  stagger?: number
  accentClassName?: string
  id?: string
}) {
  const motionEnabled = useMotionEnabled()
  const Tag = as
  const label = parts.map((part) => part.text).join(' ')

  if (!motionEnabled) {
    return (
      <Tag id={id} className={className} aria-label={label}>
        {parts.map((part, partIndex) => (
          <Fragment key={`${part.text}-${partIndex}`}>
            <span className={cn(part.accent && 'kinetic-italic', part.className)}>{part.text}</span>
            {partIndex < parts.length - 1 ? ' ' : null}
          </Fragment>
        ))}
      </Tag>
    )
  }

  // One flat token list, computed before the JSX so the stagger index is a
  // plain array index rather than a counter mutated during render.
  const tokens = parts.flatMap((part) =>
    part.text
      .split(' ')
      .filter(Boolean)
      .map((word) => ({ word, className: part.className, accent: part.accent })),
  )

  return (
    <Tag id={id} className={className} aria-label={label}>
      {tokens.map((token, order) => (
        <Fragment key={`${token.word}-${order}`}>
          <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
            <motion.span
              className={cn(
                'kinetic-word',
                token.accent && 'kinetic-italic',
                token.className,
                accentClassName,
              )}
              initial={{ y: '115%', rotate: 4, opacity: 0 }}
              animate={{ y: '0%', rotate: 0, opacity: 1 }}
              transition={{
                duration: 0.72,
                delay: delay + order * stagger,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {token.word}
            </motion.span>
          </span>
          {order < tokens.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </Tag>
  )
}
