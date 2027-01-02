import { motion } from 'motion/react'
import { useMotionEnabled } from '@/lib/motion'
import type * as React from 'react'

/**
 * Entrance animation for page sections. Decorative only: when the user asks for
 * reduced motion (or has no JS animation support) the content renders plainly.
 */
export function Reveal({
  children,
  delay = 0,
  className,
  as = 'div',
}: {
  children: React.ReactNode
  delay?: number
  className?: string
  as?: 'div' | 'section' | 'li' | 'header'
}) {
  const reduceMotion = !useMotionEnabled()
  const MotionTag = motion[as]

  // whileInView needs IntersectionObserver. If the browser (or a test DOM) has no
  // support, render the content plainly rather than crashing the whole page.
  const canObserve = typeof window !== 'undefined' && 'IntersectionObserver' in window

  if (reduceMotion || !canObserve) {
    const Tag = as
    return <Tag className={className}>{children}</Tag>
  }

  return (
    <MotionTag
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-64px' }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </MotionTag>
  )
}
