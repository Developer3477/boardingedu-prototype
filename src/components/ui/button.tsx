import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

/**
 * shadcn/ui-style button, retuned to this project's palette.
 * Variants are limited to combinations that pass contrast on their own background.
 */
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap font-heading font-semibold transition-colors disabled:pointer-events-none disabled:opacity-55 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-ivory hover:bg-primary-deep active:bg-primary-deep',
        forest: 'bg-forest text-ivory hover:bg-forest-deep',
        outline: 'border border-line bg-transparent text-navy hover:border-line-strong hover:bg-line/20',
        subtle: 'bg-ivory-deep text-navy hover:bg-hover-surface',
        ghost: 'text-navy hover:bg-line/20',
        onDark: 'bg-cta-bg text-cta-fg hover:bg-white',
        onDarkOutline: 'border border-ivory/35 text-ivory hover:border-ivory hover:bg-ivory/10',
        link: 'text-navy underline decoration-sand-deep underline-offset-4 hover:decoration-forest',
        danger: 'bg-red-700 text-white hover:bg-red-800',
      },
      size: {
        sm: 'h-9 rounded-sm px-3 text-sm [&_svg]:size-4',
        md: 'h-11 rounded-sm px-5 text-[0.9375rem] [&_svg]:size-4',
        lg: 'h-12 rounded-sm px-6 text-base [&_svg]:size-[1.125rem]',
        icon: 'size-10 rounded-sm [&_svg]:size-[1.125rem]',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        {...(asChild ? {} : { type: type ?? 'button' })}
        {...props}
      />
    )
  },
)
Button.displayName = 'Button'

export { buttonVariants }
