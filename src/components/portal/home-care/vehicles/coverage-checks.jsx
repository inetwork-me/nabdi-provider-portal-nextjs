// v1.2 coverage checks (popover 2066:13542 list · visit «المركبة» card 2×2 grid · Change vehicle): the four rows
// Service / Kit / Crew / Time, each with ✓ (tick-circle success), ✗ (close-circle destructive) or ⏱ (clock warning,
// late) and a Caption line from the visit's `coverage` (coverageView: kit, report, lastCheck, crewName, eta, due).
// Copy: homeCare.coverage.checks.* (titles) + homeCare.coverageInfo.* (lines). Server and client safe.
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { Icon } from '@/components/icons'
import { SERVICE_KEY } from '@/lib/domain/homecare'
import { firstName, kitText, time12 } from './format'

const MARK = {
  ok: { icon: 'tick-circle', cls: 'text-success' },
  no: { icon: 'close-circle', cls: 'text-destructive' },
  late: { icon: 'clock', cls: 'text-warning' },
}

/**
 * coverage: the visit's coverage (null → nothing). layout 'list' | 'grid'. serviceKey: the visit's service key (nursing,
 * iv…) for the Service line («HC-04 تغطي المحلول الوريدي»); variant 'popover' (default: «{code} تغطي …») | 'card'
 * («المركبة تغطي …»).
 */
export function CoverageChecks({ coverage, layout = 'list', serviceKey, variant = 'popover', className }) {
  const t = useTranslations('homeCare.coverage.checks')
  const ti = useTranslations('homeCare.coverageInfo')
  const locale = useLocale()
  if (!coverage) return null
  const c = coverage.checks ?? {}
  if (coverage.state === 'none' || c.service == null) {
    return <p className={cn('type-caption text-muted-foreground', className)}>{ti('noVehicle')}</p>
  }
  const key = serviceKey ?? (coverage.missing === 'service' ? SERVICE_KEY[coverage.what] : null)
  const svc = key && ti.has(`serviceShort.${key}`) ? ti(`serviceShort.${key}`) : ''
  const svcNo = key && ti.has(`serviceShortNo.${key}`) ? ti(`serviceShortNo.${key}`) : svc
  const code = coverage.vehicleCode ?? ''
  const kit = kitText(coverage.kit, locale)
  const by = (p) => firstName(p?.name, locale)
  const rows = [
    {
      key: 'service',
      mark: c.service ? 'ok' : 'no',
      text: c.service ? (variant === 'card' ? ti('serviceOkCard', { service: svc }) : ti('serviceOk', { code, service: svc })) : ti('serviceNo', { service: svcNo }),
    },
    {
      key: 'kit',
      mark: c.kit ? 'ok' : 'no',
      text: c.kit
        ? coverage.lastCheck
          ? ti('kitOk', { kit, time: time12(coverage.lastCheck.time, locale), name: by(coverage.lastCheck.by) })
          : ti('kitOkPlain', { kit })
        : coverage.report
          ? ti('kitNo', { kit, name: by(coverage.report.by), time: time12(coverage.report.time, locale) })
          : ti('kitNoPlain', { kit }),
    },
    {
      key: 'crew',
      mark: c.crew ? 'ok' : 'no',
      text: c.crew && coverage.crewName ? ti('crewOk', { name: pick(coverage.crewName.name, locale), sex: coverage.crewName.sex ?? 'm' }) : ti('crewNo'),
    },
    {
      key: 'time',
      mark: c.time ? 'ok' : 'late',
      text: coverage.eta ? ti('time', { eta: time12(coverage.eta, locale), due: time12(coverage.due, locale) }) : '',
    },
  ]
  return (
    <ul data-slot="coverage-checks" className={cn(layout === 'grid' ? 'grid grid-cols-1 gap-3 sm:grid-cols-2' : 'flex flex-col gap-3', className)}>
      {rows.map((r) => (
        <li key={r.key} data-check={r.key} data-state={r.mark} className="flex min-w-0 items-start gap-2">
          <Icon name={MARK[r.mark].icon} size={16} className={cn('mt-0.5 shrink-0', MARK[r.mark].cls)} aria-hidden="true" />
          <div className="flex min-w-0 flex-col">
            <span className="type-label-sm text-foreground">{t(r.key)}</span>
            {r.text && <span className="type-caption text-muted-foreground">{r.text}</span>}
          </div>
        </li>
      ))}
    </ul>
  )
}
