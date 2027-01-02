import * as React from 'react'
import { cn } from '@/lib/utils'

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = 'text', ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        'h-11 w-full rounded-sm border border-sand-deep bg-white px-3 text-[0.9375rem] text-ink shadow-none transition-colors',
        'placeholder:text-muted hover:border-line-strong focus:border-forest focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest',
        'disabled:cursor-not-allowed disabled:bg-ivory-deep disabled:text-muted',
        className,
      )}
      {...props}
    />
  ),
)
Input.displayName = 'Input'
