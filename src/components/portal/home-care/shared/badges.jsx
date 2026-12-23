// Home care status badges (WAVE4_MAP §2–4, D12): DS Badge soft tones from the domain maps, copy from homeCare.json.
// Server and client safe (useTranslations works in both). Each renders nothing for an unknown status.
//   Visit   awaiting warning · upcoming secondary · on the way primary · late destructive («متأخر {n} دقايق») ·
//           in session info · done success · cancelled secondary · not home destructive (gendered on the patient)
//   Prac    available success (gendered) · on a visit info · on the way primary · late destructive ·
//           on leave secondary («إجازة لين {date}») · paused secondary · licence pending warning · licence rejected destructive
//   Plan    active success · paused warning · done secondary («خلصت» / "Finished")
//   Session done success («خلصت · مؤكدة بالرمز» with confirmedAt) · in session info · scheduled secondary · on hold warning ·
//           missed destructive · cancelled secondary
import { useLocale, useTranslations } from 'next-intl'
import { Badge } from '@/components/ui/badge'
import { Icon } from '@/components/icons'
import { PLAN_BADGE, PRAC_BADGE, SESSION_BADGE, VISIT_BADGE } from '@/lib/domain/homecare'
import { formatHijri } from '@/lib/dates'

function Tone({ tone, status, className, children }) {
  return (
    <Badge variant={tone.variant} tone={tone.tone} data-status={status} className={className}>
      {children}
    </Badge>
  )
}

/** <VisitStatusBadge row={visitRow} /> (uses row.display, row.lateMin, row.patient.sex) or status / lateMin / sex props. */
export function VisitStatusBadge({ row, status, lateMin, sex, className }) {
  const t = useTranslations('homeCare.status')
  const locale = useLocale()
  const key = status ?? row?.display
  const tone = VISIT_BADGE[key]
  if (!tone) return null
  const n = lateMin ?? row?.lateMin ?? 0
  const text = key === 'late' ? t('late', { n }) : key === 'not-home' ? t('not-home', { sex: sex ?? row?.patient?.sex ?? 'm' }) : t(key)
  // v1.3: tones with an icon (patient-reply + timer-1) draw it on the physical left: after the label in Arabic
  // (B 2094:20671), before it in English (Figma EN 33:13119).
  const icon = tone.icon ? <Icon name={tone.icon} size={12} aria-hidden="true" /> : null
  return (
    <Tone tone={tone} status={key} className={className}>
      {locale === 'en' && icon}
      {text}
      {locale !== 'en' && icon}
    </Tone>
  )
}

/** The late badge alone («متأخر 12 دقايق»), e.g. next to a practitioner in Dispatch. Nothing when n ≤ 0. */
export function LateBadge({ n, className }) {
  const t = useTranslations('homeCare.status')
  if (!(n > 0)) return null
  return <Tone tone={VISIT_BADGE.late} status="late" className={className}>{t('late', { n })}</Tone>
}

/** <PracStatusBadge status={card.live} sex={card.sex} leaveUntil={card.leave?.to} />. */
export function PracStatusBadge({ status, sex = 'm', leaveUntil, className }) {
  const t = useTranslations('homeCare.pracStatus')
  const locale = useLocale()
  const tone = PRAC_BADGE[status]
  if (!tone) return null
  const text = status === 'on-leave' ? t('on-leave', { date: leaveUntil ? formatHijri(leaveUntil, locale, { year: false }) : '' }) : t(status, { sex })
  return <Tone tone={tone} status={status} className={className}>{text}</Tone>
}

export function PlanStatusBadge({ status, className }) {
  const t = useTranslations('homeCare.planStatus')
  const tone = PLAN_BADGE[status]
  if (!tone) return null
  return <Tone tone={tone} status={status} className={className}>{t(status)}</Tone>
}

/** confirmed: the session was confirmed with the patient's code → «خلصت · مؤكدة بالرمز». */
export function SessionStatusBadge({ status, confirmed = false, className }) {
  const t = useTranslations('homeCare.sessionStatus')
  const tone = SESSION_BADGE[status]
  if (!tone) return null
  return <Tone tone={tone} status={status} className={className}>{status === 'done' && confirmed ? t('doneConfirmed') : t(status)}</Tone>
}
