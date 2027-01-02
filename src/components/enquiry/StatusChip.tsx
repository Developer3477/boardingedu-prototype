import { Badge } from '@/components/ui/badge'
import { statusMeta, type EnquiryStatus } from '@/types/enquiry'

/** Status chip. The words come from STATUS_META so every screen agrees. */
export function StatusChip({
  status,
  short = false,
  className,
}: {
  status: EnquiryStatus
  short?: boolean
  className?: string
}) {
  const meta = statusMeta(status)
  return (
    <Badge className={[meta.className, className].filter(Boolean).join(' ')}>
      {short ? meta.short : meta.label}
    </Badge>
  )
}
