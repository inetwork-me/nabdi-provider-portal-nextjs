// v1.2 coverage + vehicle badges (brief §4, map §2.1). DS Badge (soft) with a start icon (COVERAGE_BADGE):
//   Covered «مغطّاة» success tick-circle · Missing «ناقصها: {what}» warning danger · Late «بتتأخر ~{n} د» warning clock ·
//   No vehicle «بدون مركبة» destructive close-circle.
// `what` = the missing kit's short name (data), else the service / crew label. Server and client safe (no state).
// Also: VehicleStatusBadge (route primary · visit info · base / off secondary · maintenance warning «في الصيانة لين …»)
// and CoverageSummaryBadge (list column «كل زياراتها مغطّاة» / «زيارة ناقصها شي» / «بتتأخر ~12 د» / «ما عليها زيارات»).
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { COVERAGE_BADGE, VEHICLE_STATUS_BADGE } from '@/lib/domain/coverage'
import { SERVICE_KEY } from '@/lib/domain/homecare'
import { hijriShort, kitText } from './format'

/** The text of a coverage badge (also the popover title). */
export function useCoverageText() {
  const t = useTranslations('homeCare.coverage')
  const ts = useTranslations('homeCare.coverageInfo.serviceShort')
  const locale = useLocale()
  return (coverage) => {
    if (!coverage) return ''
    if (coverage.state === 'covered') return t('covered')
    if (coverage.state === 'late') return t('late', { n: coverage.lateMin })
    if (coverage.state === 'none') return t('none')
    let what = ''
    if (coverage.missing === 'kit') what = kitText(coverage.kit, locale) || coverage.what || ''
    else if (coverage.missing === 'service') {
      const key = SERVICE_KEY[coverage.what]
      what = key && ts.has(key) ? ts(key) : ''
    } else what = t('checks.crew')
    return t('missing', { what })
  }
}

/** coverage = a visit row's `coverage` (null → nothing). size 'default' | 'sm' (same DS badge; sm drops the icon gap). */
export function CoverageBadge({ coverage, size = 'default', className, ...props }) {
  const text = useCoverageText()
  if (!coverage) return null
  const tone = COVERAGE_BADGE[coverage.state]
  if (!tone) return null
  return (
    <Badge variant={tone.variant} tone="soft" data-coverage={coverage.state} data-size={size} className={cn('max-w-full', className)} {...props}>
      <Icon name={tone.icon} size={12} aria-hidden="true" />
      <span className="truncate">{text(coverage)}</span>
    </Badge>
  )
}

const SUMMARY = {
  covered: COVERAGE_BADGE.covered,
  missing: COVERAGE_BADGE.missing,
  late: COVERAGE_BADGE.late,
  empty: { variant: 'secondary', icon: null },
}

/** summary = routeSummary() { state: covered | missing | late | empty, count, lateMin }. */
export function CoverageSummaryBadge({ summary, className, ...props }) {
  const t = useTranslations('homeCare.coverage.summary')
  if (!summary) return null
  const tone = SUMMARY[summary.state] ?? SUMMARY.empty
  const text = summary.state === 'missing' ? t('missing', { n: summary.count }) : summary.state === 'late' ? t('late', { n: summary.lateMin }) : t(summary.state === 'covered' ? 'covered' : 'empty')
  return (
    <Badge variant={tone.variant} tone="soft" data-summary={summary.state} className={cn('max-w-full', className)} {...props}>
      {tone.icon && <Icon name={tone.icon} size={12} aria-hidden="true" />}
      <span className="truncate">{text}</span>
    </Badge>
  )
}

/** status = route | visit | base | off | maintenance; until = ISO (maintenance). short: «في الصيانة» (dispatch card). */
export function VehicleStatusBadge({ status, until, short = false, className }) {
  const t = useTranslations('homeCare.vehicle.status')
  const locale = useLocale()
  const variant = VEHICLE_STATUS_BADGE[status]
  if (!variant) return null
  const text = status === 'maintenance' ? (short || !until ? t('maintenanceShort') : t('maintenance', { date: hijriShort(until, locale) })) : t(status)
  return (
    <Badge variant={variant} tone="soft" data-status={status} className={className}>
      {text}
    </Badge>
  )
}
