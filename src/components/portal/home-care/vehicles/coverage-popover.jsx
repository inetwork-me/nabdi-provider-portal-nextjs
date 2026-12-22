'use client'

// v1.2 Coverage popover (B 2066:13542 / EN 2073:22784), opened from a coverage badge (Visits column, vehicle list,
// vehicle route). 350 wide: title = the badge text («ناقصها: عدة المحلول»), «{visitId} · {service} · {code}», the four
// checks (CoverageChecks list), the Info fix «HC-01 فيها العدة وتوصل 2:25 م.» (coverage.fix) and the actions
// «غيّر الممارس» (Outline → caller's Substitute) + «غيّر المركبة» (Default; primary rightmost in AR, last in EN).
// Below 768 the same content in a Bottom Sheet. Tour anchors: data-tour="coverage-popover" on the content,
// "coverage-change-vehicle" on the change button.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useIsDesktop } from '@/hooks/use-media-query'
import { pick } from '@/lib/format'
import { primaryRightmost } from '@/lib/reading-order'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer'
import { useCoverageText } from './coverage-badge'
import { CoverageChecks } from './coverage-checks'
import { time12, visitIdOf } from './format'
import { LtrCodes } from './ltr-codes'

function Body({ visit, onAction, onChangeVehicle, onChangePractitioner, canChangeVehicle, mobile }) {
  const t = useTranslations('homeCare.coverageInfo')
  const locale = useLocale()
  const cov = visit.coverage
  const fix = cov.fix
  const buttons = primaryRightmost(
    [
      onChangePractitioner && (
        <Button
          key="prac"
          variant="outline"
          size={mobile ? 'lg' : 'sm'}
          className={mobile ? 'h-12 flex-1' : undefined}
          onClick={() => {
            onAction()
            onChangePractitioner(visit)
          }}
        >
          {t('changePractitioner')}
        </Button>
      ),
      canChangeVehicle && onChangeVehicle && (
        <Button
          key="vehicle"
          size={mobile ? 'lg' : 'sm'}
          className={mobile ? 'h-12 flex-1' : undefined}
          data-tour="coverage-change-vehicle"
          onClick={() => {
            onAction()
            onChangeVehicle(visit)
          }}
        >
          <Icon name="car" size={16} />
          {t('changeVehicle')}
        </Button>
      ),
    ].filter(Boolean),
    locale,
  )
  return (
    <div className="flex flex-col gap-4">
      <CoverageChecks coverage={cov} serviceKey={visit.serviceKey} />
      {fix?.code && fix.eta && (
        <Alert variant="info">
          <AlertDescription className="type-label-sm">
            <LtrCodes text={t('fix', { code: fix.code, eta: time12(fix.eta, locale) })} />
          </AlertDescription>
        </Alert>
      )}
      {buttons.length > 0 && <div className="flex items-center gap-2">{buttons}</div>}
    </div>
  )
}

/**
 * visit: a visit row with `coverage` (Visits row, or a vehicle route row { visitId, … }); children: the trigger
 * (usually the CoverageBadge wrapped in a button). onChangeVehicle(visit) · onChangePractitioner?(visit) ·
 * canChangeVehicle. No coverage → renders the trigger alone.
 */
export function CoveragePopover({ visit, children, onChangeVehicle, onChangePractitioner, canChangeVehicle = false }) {
  const desktop = useIsDesktop()
  const locale = useLocale()
  const t = useTranslations('homeCare.coverageInfo')
  const text = useCoverageText()
  const [open, setOpen] = React.useState(false)
  if (!visit?.coverage) return children
  const cov = visit.coverage
  const title = text(cov)
  const desc = t('desc', { visitId: visitIdOf(visit), service: pick(visit.serviceName, locale), code: cov.vehicleCode ?? '—' })
  const props = { visit, onAction: () => setOpen(false), onChangeVehicle, onChangePractitioner, canChangeVehicle }
  if (desktop) {
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>{children}</PopoverTrigger>
        <PopoverContent align="start" data-tour="coverage-popover" className="flex w-[350px] flex-col gap-3 rounded-xl p-5">
          <div className="flex flex-col gap-1">
            <div className="type-title text-foreground">{title}</div>
            <p className="type-body-sm text-muted-foreground">
              <LtrCodes text={desc} />
            </p>
          </div>
          <Body {...props} mobile={false} />
        </PopoverContent>
      </Popover>
    )
  }
  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>{children}</DrawerTrigger>
      <DrawerContent data-tour="coverage-popover" className="bg-card pb-8">
        <DrawerHeader className="gap-1 px-4 pt-2 text-start">
          <DrawerTitle className="type-title text-foreground">{title}</DrawerTitle>
          <DrawerDescription className="type-body-sm text-muted-foreground">
            <LtrCodes text={desc} />
          </DrawerDescription>
        </DrawerHeader>
        <div className="px-4 pt-2">
          <Body {...props} mobile />
        </div>
      </DrawerContent>
    </Drawer>
  )
}
