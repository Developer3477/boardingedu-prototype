import { cva, type VariantProps } from 'class-variance-authority'
import type * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * There is deliberately no "verified" variant: this prototype must never imply
 * that a school's details have been checked by anyone.
 */
const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-[0.75rem] font-medium leading-5',
  {
    variants: {
      variant: {
        outline: 'border-navy/20 bg-transparent text-navy',
        soft: 'border-transparent bg-forest/10 text-forest-deep',
        navy: 'border-transparent bg-navy text-ivory',
        gold: 'border-gold/60 bg-transparent text-gold-deep',
        onDark: 'border-ivory/30 bg-transparent text-ivory',
        demo: 'border-gold-deep/40 bg-gold/10 text-gold-deep',
      },
    },
    defaultVariants: { variant: 'outline' },
  },
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
