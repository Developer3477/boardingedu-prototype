import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/lib/useTheme'
import { cn } from '@/lib/utils'

/**
 * The switch. One button, two glyphs, no menu: a theme control that needs a
 * second tap to find out what it did is a worse control than none.
 *
 * It is `aria-pressed` rather than a checkbox, because the buttons around it are
 * ordinary buttons and this one is too — a reader hears "Dark theme, toggle
 * button, pressed" instead of an unexplained checkbox.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolved, toggle } = useTheme()
  const dark = resolved === 'dark'

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={cn(
        'relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-sand text-navy transition-colors hover:border-line-strong hover:bg-hover-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest lg:size-10',
        className,
      )}
    >
      <span className="relative block size-[1.125rem]" aria-hidden="true">
        <Sun
          className={cn(
            'absolute inset-0 transition-[transform,opacity] duration-300 ease-out',
            dark ? 'rotate-90 opacity-0' : 'rotate-0 opacity-100',
          )}
        />
        <Moon
          className={cn(
            'absolute inset-0 transition-[transform,opacity] duration-300 ease-out',
            dark ? 'rotate-0 opacity-100' : '-rotate-90 opacity-0',
          )}
        />
      </span>
    </button>
  )
}
