// Services badges (Wave 3, map §5.6): status, visit type, change-log result, pending-card type. DS Badge, tones from
// lib/domain/services.js, copy from messages services.{status,visitType,logResult,requestType}.
import { useTranslations } from 'next-intl'
import { Badge } from '@/components/ui/badge'
import { LOG_RESULT_BADGE, REQUEST_TYPE_BADGE, SERVICE_STATUS_BADGE, VISIT_TYPE_BADGE } from '@/lib/domain/services'

function Make({ map, ns, value, className }) {
  const t = useTranslations(ns)
  const tone = map[value]
  if (!tone) return null
  return <Badge variant={tone.variant} tone={tone.tone} data-status={value} className={className}>{t(value)}</Badge>
}

/** «معتمدة» · «تعديل سعر بالمراجعة» · «بانتظار المراجعة» · «مرفوضة». */
export const ServiceStatusBadge = ({ status, className }) => <Make map={SERVICE_STATUS_BADGE} ns="services.status" value={status} className={className} />
/** «بالعيادة» · «زيارة منزلية». */
export const VisitTypeBadge = ({ visitType, className }) => <Make map={VISIT_TYPE_BADGE} ns="services.visitType" value={visitType ?? 'clinic'} className={className} />
/** «طبّق على طول» · «بانتظار نبضي» · «اعتمدها نبضي» · «رفضها نبضي» · «انخفت» … */
export const LogResultBadge = ({ result, className }) => <Make map={LOG_RESULT_BADGE} ns="services.logResult" value={result} className={className} />
/** Pending review card: «خدمة جديدة» · «تعديل سعر» · «مرفوضة». */
export const RequestTypeBadge = ({ type, className }) => <Make map={REQUEST_TYPE_BADGE} ns="services.requestType" value={type} className={className} />
