import { Check, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCompare } from '@/lib/useCompare'
import { cn } from '@/lib/utils'

/** Add/remove a school from the compare list. State lives in CompareProvider. */
export function CompareToggle({
  slug,
  schoolName,
  size = 'sm',
  className,
}: {
  slug: string
  schoolName: string
  size?: 'sm' | 'md'
  className?: string
}) {
  const { isCompared, toggle } = useCompare()
  const active = isCompared(slug)

  return (
    <Button
      variant={active ? 'subtle' : 'outline'}
      size={size}
      aria-pressed={active}
      aria-label={active ? `Remove ${schoolName} from comparison` : `Add ${schoolName} to comparison`}
      onClick={() => toggle(slug)}
      className={cn(active && 'border-transparent bg-forest/10 text-forest-deep', className)}
    >
      {active ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
      <span className="whitespace-nowrap" aria-hidden="true">
        {active ? 'In compare' : 'Compare'}
      </span>
    </Button>
  )
}
