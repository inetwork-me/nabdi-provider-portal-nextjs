// Booking status badge (List «الحالة», Detail status row; WAVE2_MAP §2.2): DS Badge, tone per status.
//   مؤكد primary-soft · حضر success-soft · بالانتظار info-soft · لم يحضر destructive-soft · ملغي muted ·
//   تغيّر موعده warning-soft · بانتظار ردك warning-soft.
// Pass a booking / request row (`row`, mapped with listBadgeStatus: in-session / done read «حضر») or a list status key
// (`status`). Case badges: <CaseStatusBadge status="draft|sent|paid" />. Works in server and client components.
import { useLocale, useTranslations } from 'next-intl'
import { Badge } from '@/components/ui/badge'
import { Icon } from '@/components/icons'
import { CASE_BADGE, STATUS_BADGE, listBadgeStatus } from '@/lib/domain/bookings'

/** <StatusBadge row={booking} /> or <StatusBadge status="checked-in" />. Renders nothing for an unknown status. */
export function StatusBadge({ row, status, className }) {
  const t = useTranslations('bookings.status')
  const locale = useLocale()
  const key = status ?? listBadgeStatus(row)
  const tone = STATUS_BADGE[key]
  if (!tone) return null
  return (
    <Badge variant={tone.variant} tone={tone.tone} data-status={key} className={className}>
      {/* v1.3: «بانتظار رد المريض» draws timer-1 on the physical left: after the label in AR (18:6567), before in EN (33:13119). */}
      {locale === 'en' && tone.icon && <Icon name={tone.icon} size={12} aria-hidden="true" />}
      {t(key)}
      {locale !== 'en' && tone.icon && <Icon name={tone.icon} size={12} aria-hidden="true" />}
    </Badge>
  )
}

/** <CaseStatusBadge status="draft" /> → «مسودة» (secondary) · sent «بانتظار موافقة المريض» (warning) · paid «مدفوعة» (success). */
export function CaseStatusBadge({ status, className }) {
  const t = useTranslations('bookings.status.case')
  const tone = CASE_BADGE[status]
  if (!tone) return null
  return (
    <Badge variant={tone.variant} tone={tone.tone} data-status={status} className={className}>
      {t(status)}
    </Badge>
  )
}
