// v1.2 vehicle display parts shared by the list, the cards and the vehicle page (server and client safe):
//   VehicleIdentity  Plate sm + «HC-01» (Label, primary) + type (Caption muted)
//   CrewStack        overlapping avatars of today's working crew + names («ماجد السبيعي · ريما الحارثي»), leave lines
//                    «هند العمري إجازة», or «ما فيه طاقم اليوم»
//   ServiceChips     Badge secondary chips «تمريض · جروح · محلول» (+ extras أكسجين / نقل مريض)
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { Badge } from '@/components/ui/badge'
import { Plate } from '@/components/nabdi/plate'
import { PractitionerAvatar } from '@/components/portal/home-care/shared/practitioner-cell'
import { chipKeys } from './format'

export function VehicleIdentity({ vehicle, className }) {
  const th = useTranslations('homeCare')
  return (
    <div className={cn('flex min-w-0 items-center gap-3', className)}>
      {vehicle.plate && <Plate size="sm" number={vehicle.plate.number} letters={vehicle.plate.letters} lettersLatin={vehicle.plate.latin} />}
      <div className="flex min-w-0 flex-col">
        <bdi dir="ltr" className="type-label text-primary">
          {vehicle.code}
        </bdi>
        <span className="truncate type-caption text-muted-foreground">{th(`vehicle.type.${vehicle.type}`)}</span>
      </div>
    </div>
  )
}

/** crew: crewRows [{ name, initials, onLeave, … }]. align 'center' (list column) | 'start' (cards). */
export function CrewStack({ crew = [], align = 'start', className }) {
  const t = useTranslations('homeCare.vehicles')
  const locale = useLocale()
  const working = crew.filter((c) => !c.onLeave)
  const leave = crew.filter((c) => c.onLeave)
  if (!crew.length) return <span className={cn('type-caption text-muted-foreground', className)}>{t('crewNone')}</span>
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', align === 'center' ? 'items-center text-center' : 'items-start text-start', className)}>
      {working.length > 0 && (
        <div className="flex -space-x-2 rtl:space-x-reverse" aria-hidden="true">
          {working.map((c) => (
            <PractitionerAvatar key={c.id} practitioner={c} size="sm" className="size-9 ring-2 ring-card" />
          ))}
        </div>
      )}
      <div className="flex min-w-0 flex-col">
        {working.length > 0 && <span className="type-caption text-foreground">{working.map((c) => pick(c.name, locale)).join(' · ')}</span>}
        {leave.map((c) => (
          <span key={c.id} className="type-caption text-muted-foreground">
            {t('crewLeave', { name: pick(c.name, locale) })}
          </span>
        ))}
      </div>
    </div>
  )
}

export function ServiceChips({ serviceIds = [], extras = [], className }) {
  const th = useTranslations('homeCare.vehicle.serviceChips')
  const keys = chipKeys(serviceIds, extras)
  if (!keys.length) return null
  return (
    <ul className={cn('flex flex-wrap gap-1.5', className)}>
      {keys.map((k) => (
        <li key={k}>
          <Badge variant="secondary" tone="soft">
            {th.has(k) ? th(k) : k}
          </Badge>
        </li>
      ))}
    </ul>
  )
}
