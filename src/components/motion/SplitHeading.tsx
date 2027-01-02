import { motion } from 'motion/react'
import { useMemo } from 'react'
import { cn } from '@/lib/utils'
import { usePrefersReducedMotion } from '@/lib/usePrefersReducedMotion'

export interface HeadingPart {
  text: string
  className?: string
}

/**
 * Expressive typography: every word rises from behind its own mask, in reading
 * order, as the heading paints.
 *
 * Two rules keep this honest.
 *
 *  1. **The words are real text.** They are ordinary nodes separated by ordinary
 *     spaces, so the heading reads, wraps, selects, translates and matches case
 *     exactly as a plain `<h1>` would — search engines and screen readers get the
 *     sentence, not a pile of `<div>`s.
 *  2. **The accessible name is fixed, not inferred.** Splitting a sentence into
 *     inline-block spans loses the whitespace-only nodes between words in the
 *     accessibility name computation — measured, not guessed: the computed name
 *     came back as "Chooseaboardingschoolwithfewerguesses." So the animated
 *     version carries the plain sentence as `aria-label`. The visible text and
 *     the spoken text are the same string.
 *  3. **Reduced motion removes the machinery.** The plain element is returned,
 *     not a version with the same marks and zero-duration animations, so nothing
 *     is left to go wrong.
 *
 * The mask is a fixed-height `inline-block` with `overflow: hidden`; the word
 * inside is translated on the compositor, so a 60-word heading still costs one
 * transform per word and no layout work.
 */
export function SplitHeading({
  parts,
  as: Tag = 'h1',
  className,
  delay = 0,
  stagger = 0.045,
}: {
  parts: HeadingPart[]
  as?: 'h1' | 'h2' | 'p'
  className?: string
  delay?: number
  stagger?: number
}) {
  const reduceMotion = usePrefersReducedMotion()
  const words = useMemo(
    () =>
      parts.flatMap((part) =>
        part.text
          .split(' ')
          .filter((word) => word.length > 0)
          .map((text) => ({ text, className: part.className })),
      ),
    [parts],
  )

  if (reduceMotion) {
    return (
      <Tag className={className}>
        {parts.map((part, index) => (
          <span key={index} className={part.className}>
            {part.text}
            {index < parts.length - 1 ? ' ' : null}
          </span>
        ))}
      </Tag>
    )
  }

  return (
    <Tag className={className} aria-label={parts.map((part) => part.text).join(' ')}>
      {words.map((word, index) => (
        <span
          key={`${word.text}-${index}`}
          className="inline-block overflow-hidden pb-[0.12em] align-bottom"
        >
          <motion.span
            className={cn('inline-block', word.className)}
            initial={{ y: '115%' }}
            animate={{ y: '0%' }}
            transition={{
              duration: 0.72,
              delay: delay + index * stagger,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {word.text}
          </motion.span>
          {index < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </Tag>
  )
}
