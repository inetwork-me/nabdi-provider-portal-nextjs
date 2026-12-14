// Report status badge (map §2.4 Reported): under-review warning «قيد المراجعة» · removed success «انحذف» ·
// declined secondary «انرفض البلاغ · التقييم باقي». Withdrawn / none → nothing. Server and client safe.
import { useTranslations } from 'next-intl'
import { Badge } from '@/components/ui/badge'
import { REPORT_BADGE } from '@/lib/domain/reviews'

export function ReportBadge({ status, className }) {
  const t = useTranslations('reviews.reportStatus')
  const tone = REPORT_BADGE[status]
  if (!tone) return null
  return (
    <Badge variant={tone.variant} tone={tone.tone} data-status={status} className={className}>
      {t(status)}
    </Badge>
  )
}
