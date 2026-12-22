'use client'

// v1.2 visit detail «المركبة» / "Vehicle" card (NB-HV-4821 AR 2027:2910 / 768 2027:3486 · EN 2037:12389 / 2037:13155;
// brief §7.6, map §2.8). Main column after the Timeline at 1440; after the Practitioner card at 768.
//   Head: title + coverage badge (end).
//   Vehicle line: Plate sm · «HC-02 · سيارة» (Label) + «نواف الزهراني يسوق المركبة · طالعة من 7:40 ص» (Caption).
//   The four checks (builder A's CoverageChecks, 2 × 2 grid). Outline «غيّر المركبة» (car) → Change vehicle (rights).
//   Field (own vehicle, D9): Outline «مركبتك اليوم» → /home-care/vehicles/<code>; no change button.
// Data: visitDetail().vehicle ({ code, type, plate, driver, startedAt, coverage, own, href }) — null → no card.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { formatTime } from '@/lib/format'
import { Icon } from '@/components/icons'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Plate } from '@/components/nabdi/plate'
import { CoverageBadge } from '@/components/portal/home-care/vehicles/coverage-badge'
import { CoverageChecks } from '@/components/portal/home-care/vehicles/coverage-checks'
import { useNames } from './format'

const ltr = (s) => `\u2066${s}\u2069`

export function VisitVehicleCard({ vehicle, serviceKey, canChange, onChange, className }) {
  const t = useTranslations('homeCare')
  const tv = useTranslations('homeCare.detail.vehicle')
  const locale = useLocale()
  const n = useNames()
  if (!vehicle) return null
  const has = Boolean(vehicle.code)
  const driver = vehicle.driver
  const sub = [
    driver ? tv('drives', { name: n.full(driver.name), sex: driver.sex ?? 'm' }) : null,
    vehicle.startedAt ? tv('out', { time: formatTime(vehicle.startedAt, locale) }) : null,
  ].filter(Boolean)
  const title = has ? `${ltr(vehicle.code)} · ${t(`vehicle.type.${vehicle.type}`)}` : tv('none')
  return (
    <Card data-tour="visit-vehicle" className={className ?? 'gap-4 md:p-6'}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="type-title text-foreground">{tv('title')}</h2>
        {vehicle.coverage && (
          <span data-tour="visit-coverage" data-state={vehicle.coverage.state} className="inline-flex">
            <CoverageBadge coverage={vehicle.coverage} />
          </span>
        )}
      </div>
      {has && (
        <div className="flex min-w-0 items-center gap-3">
          {vehicle.plate && <Plate size="sm" number={vehicle.plate.number} letters={vehicle.plate.letters} lettersLatin={vehicle.plate.latin} />}
          <div className="flex min-w-0 flex-col">
            <span className="truncate type-label text-foreground">{title}</span>
            {sub.length > 0 && <span className="truncate type-caption text-muted-foreground">{sub.join(' · ')}</span>}
          </div>
        </div>
      )}
      {vehicle.own && vehicle.href && (
        <Button variant="outline" size="sm" className="self-start" asChild>
          <Link href={vehicle.href}>
            <Icon name="car" size={16} />
            {tv('own')}
          </Link>
        </Button>
      )}
      {vehicle.coverage && <CoverageChecks coverage={vehicle.coverage} layout="grid" variant="card" serviceKey={serviceKey} />}
      {canChange && (
        <Button variant="outline" size="sm" className="self-start" onClick={onChange} data-tour="visit-change-vehicle">
          <Icon name="car" size={16} />
          {t('actions.changeVehicle')}
        </Button>
      )}
    </Card>
  )
}
