import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import * as React from 'react'
import { cn } from '@/lib/utils'

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export const DialogClose = DialogPrimitive.Close

interface DialogContentProps {
  /** Accessible name. Required: every dialog needs one for screen readers. */
  title: string
  description?: string
  /** Hide the visible title while keeping it available to assistive tech. */
  hideTitle?: boolean
  side?: 'center' | 'right'
  className?: string
  children: React.ReactNode
}

export function DialogContent({
  title,
  description,
  hideTitle = false,
  side = 'center',
  className,
  children,
}: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="anim-overlay fixed inset-0 z-50 bg-navy/45" />
      <DialogPrimitive.Content
        className={cn(
          'fixed z-50 bg-ivory shadow-lift focus:outline-none',
          side === 'center' &&
            'anim-panel left-1/2 top-1/2 max-h-[88vh] w-[min(94vw,42rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-sm border border-sand',
          side === 'right' &&
            'anim-sheet inset-y-0 right-0 h-full w-[min(94vw,26rem)] overflow-y-auto border-l border-sand pt-[var(--safe-top)] pb-[var(--safe-bottom)]',
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-sand px-5 py-4">
          <div>
            <DialogPrimitive.Title
              className={cn('display-3 text-navy', hideTitle && 'sr-only')}
            >
              {title}
            </DialogPrimitive.Title>
            {description ? (
              <DialogPrimitive.Description className="mt-1 text-sm text-muted">
                {description}
              </DialogPrimitive.Description>
            ) : null}
          </div>
          {/* 36px was a mouse-sized target. 44px on touch, back to 36 from sm
              where a cursor is doing the pointing. */}
          <DialogPrimitive.Close
            className="-mr-1 flex size-11 shrink-0 items-center justify-center rounded-sm text-navy transition-colors hover:bg-line/20 sm:size-9"
            aria-label="Close"
          >
            <X className="size-5" aria-hidden="true" />
          </DialogPrimitive.Close>
        </div>
        <div className="px-5 py-5">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}
