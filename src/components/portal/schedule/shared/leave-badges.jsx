// Schedule badges (Wave 3, map §5.4): leave status / type and holiday mode. DS Badge, tones from lib/domain/leave.js,
// copy from messages schedule.{leaveStatus,leaveType,holidayMode}. Works in server and client components.
import { useTranslations } from 'next-intl'
import { Badge } from '@/components/ui/badge'
import { HOLIDAY_BADGE, LEAVE_STATUS_BADGE, LEAVE_TYPE_BADGE, holidayBadgeKey } from '@/lib/domain/leave'

/** <LeaveStatusBadge status="pending|approved|declined|ended" /> (pass the row's displayStatus). */
export function LeaveStatusBadge({ status, className }) {
  const t = useTranslations('schedule.leaveStatus')
  const tone = LEAVE_STATUS_BADGE[status]
  if (!tone) return null
  return <Badge variant={tone.variant} tone={tone.tone} data-status={status} className={className}>{t(status)}</Badge>
}

/** <LeaveTypeBadge type="annual|sick|emergency" /> «إجازة سنوية» (Secondary Soft). */
export function LeaveTypeBadge({ type, className }) {
  const t = useTranslations('schedule.leaveType')
  if (!['annual', 'sick', 'emergency'].includes(type)) return null
  return <Badge variant={LEAVE_TYPE_BADGE.variant} tone={LEAVE_TYPE_BADGE.tone} className={className}>{t(type)}</Badge>
}

/** <HolidayBadge holiday={row} /> «مغلق» · «مغلق · الطوارئ شغالة» · «ساعات مختصرة» (or pass `badge` from holidaysFor). */
export function HolidayBadge({ holiday, badge, className }) {
  const t = useTranslations('schedule.holidayMode')
  const key = badge ?? (holiday ? holidayBadgeKey(holiday) : null)
  const tone = HOLIDAY_BADGE[key]
  if (!tone) return null
  return <Badge variant={tone.variant} tone={tone.tone} className={className}>{t(key)}</Badge>
}
