'use client'

// v1.2 Vehicle page (B 1440 2069:2 HC-01 · 2069:1022 HC-04 (missing) · 768 2069:1580 · field 2069:2209; EN 2073:*;
// brief §7.2, map §1.B / §2.4). Compact top: crumbs «الرئيسية › الرعاية المنزلية › HC-01» + actions row
// «فحص العدة» (Default, task-square) · «عدّل البيانات» (Outline, manage only). Below 1024: round primary + ⋯ «المزيد»
// (edit · reorder · out of service / back in service). Field users (D9, own vehicle): primary only, no ⋯.
// Header card: Plate + «HC-01 · سيارة مجهزة» + «طالعة من 7:30 ص · فرع العزيزية» + status / coverage badges, then
// «طاقم اليوم» (who drives; on leave greyed). Coverage note row: Info «HC-04 ناقصها … HC-01 تقدر تغطي …» + Outline
// «انقلها لـ HC-01» | Warning «عدة المحلول ناقصة …» + Default «غيّر المركبة» (manage only); field: Info «هذي مركبتك اليوم…».
// 1440: main (route «جولة اليوم» with «رتّب الجولة», map «وين المركبة الحين») | side 380 («الخدمات والعدة», «بيانات
// المركبة» + doc due Warning). Below 1024: one column route → map → kits → details. Maintenance: a Warning with
// «رجّعها للخدمة». Coverage badges on route stops open the coverage popover (not covered only).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { Icon } from '@/components/icons'
import { Link } from '@/i18n/navigation'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Plate } from '@/components/nabdi/plate'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { PageActions } from '@/components/portal/page-top'
import { useRouteTop } from '@/components/portal/pages/route-top'
import { MapPlaceholder } from '@/components/portal/map-placeholder'
import { PractitionerAvatar } from '@/components/portal/home-care/shared/practitioner-cell'
import { SubstituteDialog } from '@/components/portal/home-care/visit'
import { ChangeVehicleDialog } from './change-vehicle-dialog'
import { CoverageBadge, CoverageSummaryBadge, VehicleStatusBadge } from './coverage-badge'
import { CoveragePopover } from './coverage-popover'
import { KitCheckDialog } from './kit-check-dialog'
import { OutOfServiceDialog, useBackInService } from './out-of-service-dialog'
import { ReorderDialog } from './reorder-dialog'
import { ServiceChips } from './parts'
import { VehicleSheet } from './vehicle-sheet'
import { firstName, hijriLong, hijriShort, kitText, time12 } from './format'
import { LtrCodes } from './ltr-codes'

/* ---------------- Page top ---------------- */

function VehicleTop({ detail, on }) {
  const t = useTranslations('homeCare.vehicles.detail')
  const locale = useLocale()
  const top = useRouteTop({ crumbLabel: detail.vehicle.code })
  if (!top) return null
  const base = top.actions ?? {}
  const manage = detail.mode === 'manage'
  const r = detail.rights
  const maintenanceText =
    detail.day.status === 'maintenance'
      ? t('maintenance', {
          code: detail.vehicle.code,
          date: hijriShort(detail.vehicle.outOfService?.until, locale),
        })
      : null
  const primary = base.primary && {
    ...base.primary,
    href: undefined,
    onClick: on.kitCheck,
    disabledReason: r.kitCheck ? undefined : (maintenanceText ?? undefined),
    disabled: !r.kitCheck,
  }
  const secondary = manage && r.edit && base.secondary ? { ...base.secondary, href: undefined, onClick: on.edit } : undefined
  const more = manage
    ? [
        r.reorder && {
          key: 'reorder',
          label: t('menu.reorder'),
          icon: 'sort',
          onSelect: on.reorder,
        },
        r.outOfService && {
          key: 'oos',
          label: t('menu.outOfService'),
          icon: 'minus-cirlce',
          onSelect: on.outOfService,
          variant: 'destructive',
        },
        r.backInService && {
          key: 'back',
          label: t('menu.backInService'),
          icon: 'refresh',
          onSelect: on.backInService,
        },
      ].filter(Boolean)
    : []
  return (
    <>
      <PageCrumbs items={top.crumbs} />
      <div data-slot="tabs-row" className="flex min-w-0 items-center justify-end gap-2">
        <PageActions actions={{ secondary, primary, more }} />
      </div>
    </>
  )
}

/* ---------------- Header ---------------- */

function CrewMember({ person }) {
  const t = useTranslations('homeCare.vehicles.detail')
  const tp = useTranslations('homeCare.profession')
  const locale = useLocale()
  const sex = person.sex ?? 'm'
  const profession = person.profession && tp.has(person.profession) ? tp(person.profession, { sex }) : ''
  const sub = person.onLeave ? t('onLeave', { profession, date: hijriShort(person.leaveUntil, locale) }) : person.drives ? t('drives', { profession, sex }) : profession
  return (
    <li className={cn('flex min-w-0 items-center gap-3', person.onLeave && 'opacity-60')}>
      <PractitionerAvatar practitioner={person} className={cn(person.onLeave && 'grayscale')} />
      <div className="flex min-w-0 flex-col">
        <span className={cn('type-label', person.onLeave ? 'text-muted-foreground' : 'text-foreground')}>{pick(person.name, locale)}</span>
        <span className="type-caption text-muted-foreground">{sub}</span>
      </div>
    </li>
  )
}

function HeaderCard({ detail }) {
  const t = useTranslations('homeCare.vehicles.detail')
  const tv = useTranslations('homeCare.vehicles')
  const th = useTranslations('homeCare')
  const locale = useLocale()
  const v = detail.vehicle
  const branch = pick(v.branch?.name, locale)
  return (
    <Card data-tour="vehicle-header" className="gap-6 p-6 max-md:p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-4">
          {v.plate && <Plate number={v.plate.number} letters={v.plate.letters} lettersLatin={v.plate.latin} />}
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="type-title text-foreground">
              <LtrCodes
                text={t('title', {
                  code: v.code,
                  type: th(`vehicle.type.${v.type}`),
                })}
              />
            </h2>
            {detail.day.startTime ? (
              <p className="type-caption text-muted-foreground">
                {t('outSince', {
                  time: time12(detail.day.startTime, locale),
                  branch,
                })}
              </p>
            ) : (
              branch && <p className="type-caption text-muted-foreground">{branch}</p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <VehicleStatusBadge status={detail.day.status} until={v.outOfService?.until} />
          {detail.day.status !== 'maintenance' && <CoverageSummaryBadge summary={detail.coverage} />}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <span className="type-label-sm text-muted-foreground">{t('crewTitle')}</span>
        {detail.crew.length ? (
          <ul className="flex flex-wrap items-center gap-x-8 gap-y-4">
            {detail.crew.map((p) => (
              <CrewMember key={p.id} person={p} />
            ))}
          </ul>
        ) : (
          <span className="type-caption text-muted-foreground">{tv('crewNone')}</span>
        )}
      </div>
    </Card>
  )
}

/* ---------------- Coverage note ---------------- */

function NoteRow({ detail, noteVisit, onChange }) {
  const t = useTranslations('homeCare.vehicles.detail')
  const locale = useLocale()
  const note = detail.note
  if (detail.mode === 'field') {
    return (
      <Alert variant="info">
        <AlertDescription className="text-current">{t('field.info')}</AlertDescription>
      </Alert>
    )
  }
  if (!note) return null
  const patient = pick(note.patient?.name, locale)
  const kit = kitText(note.kit, locale)
  const text =
    note.tone === 'info'
      ? t('noteInfo', {
          from: note.from,
          kit,
          code: detail.vehicle.code,
          patient,
          time: time12(note.time, locale),
          eta: time12(note.eta, locale),
        })
      : t('noteWarning', { kit, patient, time: time12(note.time, locale) })
  const canAct = detail.rights.changeVehicle && noteVisit
  return (
    <div className="flex items-center gap-4 max-md:flex-col max-md:items-stretch">
      <Alert variant={note.tone === 'info' ? 'info' : 'warning'} className="flex-1">
        <AlertDescription className="text-current">
          <LtrCodes text={text} />
        </AlertDescription>
      </Alert>
      {canAct &&
        (note.tone === 'info' ? (
          <Button variant="outline" onClick={() => onChange(noteVisit)} className="shrink-0 max-md:h-11">
            <Icon name="car" size={16} />
            <LtrCodes text={t('noteMove', { code: detail.vehicle.code })} />
          </Button>
        ) : (
          <Button onClick={() => onChange(noteVisit)} className="shrink-0 max-md:h-11">
            <Icon name="car" size={16} />
            {t('noteChange')}
          </Button>
        ))}
    </div>
  )
}

/* ---------------- Route ---------------- */

function RouteStop({ row, first, driverSex, canChangeVehicle, on }) {
  const t = useTranslations('homeCare.vehicles.detail.route')
  const locale = useLocale()
  const visit = { ...row, id: row.visitId }
  const missing = row.coverage?.state === 'missing' || row.coverage?.state === 'none'
  const sub = row.doneAt
    ? t('done', { time: time12(row.doneAt, locale) })
    : row.eta
      ? first
        ? t('eta', { sex: driverSex, time: time12(row.eta, locale) })
        : t('etaFuture', { time: time12(row.eta, locale) })
      : null
  const badge = <CoverageBadge coverage={row.coverage} />
  const gap = row.coverage && row.coverage.state !== 'covered' && !row.coverage.closed
  return (
    <li className={cn('flex items-center gap-4 px-6 py-4 max-md:px-4', row.current ? 'bg-primary-soft' : missing && 'bg-warning-soft')}>
      <span
        className={cn(
          'flex size-7 shrink-0 items-center justify-center rounded-full type-caption font-semibold',
          row.current ? 'bg-primary text-primary-foreground' : row.doneAt ? 'bg-success-soft text-success-soft-foreground' : 'bg-muted text-muted-foreground',
        )}
        aria-hidden="true"
      >
        {row.no}
      </span>
      <div className="flex min-w-0 flex-1 items-center gap-4 max-sm:flex-col max-sm:items-start max-sm:gap-1.5">
        <div className="flex w-28 shrink-0 flex-col max-md:w-24 max-sm:w-auto max-sm:flex-row max-sm:items-baseline max-sm:gap-2">
          <span className="type-label text-foreground">{time12(row.time, locale)}</span>
          {sub && <span className="type-caption text-muted-foreground">{sub}</span>}
        </div>
        <div className="flex min-w-0 flex-1 flex-col max-sm:w-full">
          <Link
            href={`/home-care/visits/${row.visitId}`}
            className="truncate rounded-sm type-label text-foreground outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {pick(row.patient?.name, locale)}
          </Link>
          <span className="truncate type-caption text-muted-foreground">
            {[pick(row.serviceName, locale), pick(row.district?.name, locale)].filter(Boolean).join(' · ')}
          </span>
        </div>
        <div className="shrink-0 max-sm:max-w-full">
          {gap ? (
            <CoveragePopover
              visit={visit}
              canChangeVehicle={canChangeVehicle}
              onChangeVehicle={(v) => on.change(v)}
              onChangePractitioner={canChangeVehicle ? (v) => on.substitute(v) : undefined}
            >
              <button
                type="button"
                aria-haspopup="dialog"
                className="inline-flex rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 max-md:min-h-11 max-md:items-center"
              >
                {badge}
              </button>
            </CoveragePopover>
          ) : (
            badge
          )}
        </div>
      </div>
    </li>
  )
}

function RouteCard({ detail, on }) {
  const t = useTranslations('homeCare.vehicles.detail')
  const manage = detail.mode === 'manage'
  const driver = detail.crew.find((c) => c.drives && !c.onLeave) ?? detail.crew.find((c) => !c.onLeave)
  const firstOpen = detail.route.find((r) => !r.doneAt && r.eta)?.visitId
  return (
    <Card data-tour="vehicle-route" className="gap-0 overflow-hidden p-0 md:p-0">
      <div className="flex min-h-16 items-center justify-between gap-4 border-b px-6 py-4 max-md:px-4">
        <h2 className="type-h4 text-foreground">{t('route.title')}</h2>
        {manage && (
          <Button data-tour="vehicle-reorder" variant="outline" size="sm" onClick={on.reorder} disabled={!detail.rights.reorder} className="max-md:h-11">
            <Icon name="sort" size={16} />
            {t('menu.reorder')}
          </Button>
        )}
      </div>
      {detail.route.length ? (
        <ol className="divide-y">
          {detail.route.map((r) => (
            <RouteStop key={r.visitId} row={r} first={r.visitId === firstOpen} driverSex={driver?.sex ?? 'f'} canChangeVehicle={detail.rights.changeVehicle} on={on} />
          ))}
        </ol>
      ) : (
        <p className="px-6 py-8 text-center type-body-sm text-muted-foreground">{t('route.empty')}</p>
      )}
      <p className="border-t px-6 py-3 type-caption text-muted-foreground max-md:px-4">{manage ? t('route.note') : t('route.noteField')}</p>
    </Card>
  )
}

function MapCard({ detail }) {
  const t = useTranslations('homeCare.vehicles.detail.map')
  const locale = useLocale()
  const pins = detail.map.pins.map((p) => ({
    ...p,
    name: p.name ? pick(p.name, locale) : undefined,
  }))
  return (
    <Card data-tour="vehicle-map" className="gap-4 p-6 max-md:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="type-h4 text-foreground">{t('title')}</h2>
        {detail.map.source && (
          <span className="rounded-full bg-muted px-2.5 py-0.5 type-caption text-muted-foreground">{t('chip', { name: firstName(detail.map.source.name, locale) })}</span>
        )}
      </div>
      <MapPlaceholder pins={pins} height={260} />
    </Card>
  )
}

/* ---------------- Side ---------------- */

function KitsCard({ detail }) {
  const t = useTranslations('homeCare.vehicles.detail.kits')
  const locale = useLocale()
  const last = detail.lastCheck
  const report = detail.report
  return (
    <Card data-tour="vehicle-kits" className="gap-4 p-6 max-md:p-5">
      <h2 className="type-h4 text-foreground">{t('title')}</h2>
      <ServiceChips serviceIds={detail.vehicle.serviceIds} extras={detail.vehicle.extras} />
      <ul data-tour="vehicle-kit-last" className="flex flex-col gap-4">
        {detail.kits.map((k) => {
          const missing = k.state === 'missing'
          const ok = k.state === 'ok'
          const sub = missing
            ? report
              ? t('missing', {
                  name: firstName(report.by?.name, locale),
                  time: time12(report.time, locale),
                })
              : null
            : ok && last
              ? t('last', {
                  time: time12(last.time, locale),
                  name: firstName(last.by?.name, locale),
                })
              : t('unchecked')
          return (
            <li key={k.id} className="flex items-start gap-3">
              <Icon
                name={missing ? 'close-circle' : ok ? 'tick-circle' : 'clock'}
                size={20}
                className={cn('mt-0.5 shrink-0', missing ? 'text-destructive' : ok ? 'text-success' : 'text-muted-foreground')}
              />
              <div className="flex min-w-0 flex-col">
                <span className="type-label text-foreground">{pick(k.kit?.name, locale)}</span>
                {sub && <span className={cn('type-caption', missing ? 'text-destructive' : 'text-muted-foreground')}>{sub}</span>}
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

function InfoCard({ detail }) {
  const t = useTranslations('homeCare.vehicles.detail.info')
  const th = useTranslations('homeCare')
  const locale = useLocale()
  const v = detail.vehicle
  const docs = Object.fromEntries(detail.docs.map((d) => [d.key, d]))
  const type = th(`vehicle.type.${v.type}`)
  const rows = [
    {
      key: 'type',
      label: t('type'),
      value: v.model ? t('typeModel', { type, model: pick(v.model, locale) }) : type,
    },
    v.visitsPerDay != null && {
      key: 'perDay',
      label: t('perDay'),
      value: t('perDayValue', { n: v.visitsPerDay }),
    },
    v.driver && {
      key: 'driver',
      label: t('driver'),
      value: pick(v.driver.name, locale),
    },
    ...['registration', 'insurance', 'inspection'].map(
      (k) =>
        docs[k] && {
          key: k,
          label: t(k),
          value: hijriLong(docs[k].date, locale),
          due: docs[k].due,
        },
    ),
  ].filter(Boolean)
  const w = detail.dueWarning
  return (
    <Card data-tour="vehicle-info" className="gap-4 p-6 max-md:p-5">
      <h2 className="type-h4 text-foreground">{t('title')}</h2>
      <dl className="flex flex-col gap-3">
        {rows.map((r) => (
          <div key={r.key} className="flex items-baseline justify-between gap-4">
            <dt className="type-body-sm text-muted-foreground">{r.label}</dt>
            <dd className="text-end type-label text-foreground">{r.value}</dd>
          </div>
        ))}
      </dl>
      {w && (
        <Alert variant="warning">
          <AlertDescription className="text-current">
            <LtrCodes
              text={t('dueWarning', {
                doc: t(`dueDoc.${w.key}`),
                code: v.code,
                date: hijriShort(w.date, locale),
                n: w.daysLeft,
              })}
            />
          </AlertDescription>
        </Alert>
      )}
    </Card>
  )
}

/* ---------------- View ---------------- */

/**
 * detail = vehicleDetail(s, code); noteVisit = the visits row of detail.note (Visits shape, for Change vehicle);
 * today = demo date (YYYY-MM-DD).
 */
export function VehicleDetailView({ detail, noteVisit = null, today }) {
  const t = useTranslations('homeCare.vehicles.detail')
  const locale = useLocale()
  const [overlay, setOverlay] = React.useState(null)
  const { back } = useBackInService()
  const v = detail.vehicle
  const close = (o) => !o && setOverlay(null)
  const on = {
    kitCheck: () => setOverlay({ kind: 'kit' }),
    edit: () => setOverlay({ kind: 'edit' }),
    reorder: () => setOverlay({ kind: 'reorder' }),
    outOfService: () => setOverlay({ kind: 'oos' }),
    backInService: () => back(v.code),
    change: (visit) => setOverlay({ kind: 'change', visit }),
    substitute: (visit) => setOverlay({ kind: 'substitute', visit }),
  }
  const maintenance = detail.day.status === 'maintenance'
  return (
    <>
      <VehicleTop detail={detail} on={on} />
      <div className="flex min-w-0 flex-col gap-6">
        <HeaderCard detail={detail} />
        {maintenance && (
          <Alert
            variant="warning"
            action={
              detail.rights.backInService ? (
                <Button variant="outline" size="sm" onClick={on.backInService} className="max-md:h-11">
                  <Icon name="refresh" size={16} />
                  {t('menu.backInService')}
                </Button>
              ) : undefined
            }
          >
            <AlertDescription className="text-current">
              <LtrCodes
                text={t('maintenance', {
                  code: v.code,
                  date: hijriShort(v.outOfService?.until, locale),
                })}
              />
            </AlertDescription>
          </Alert>
        )}
        <NoteRow detail={detail} noteVisit={noteVisit} onChange={on.change} />
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-w-0 flex-col gap-6">
            <RouteCard detail={detail} on={on} />
            <MapCard detail={detail} />
          </div>
          <div className="flex min-w-0 flex-col gap-6">
            <KitsCard detail={detail} />
            <InfoCard detail={detail} />
          </div>
        </div>
      </div>
      <KitCheckDialog open={overlay?.kind === 'kit'} onOpenChange={close} code={v.code} detail={detail} today={today} />
      {detail.mode === 'manage' && (
        <>
          <VehicleSheet mode="edit" open={overlay?.kind === 'edit'} onOpenChange={close} code={v.code} />
          <ReorderDialog open={overlay?.kind === 'reorder'} onOpenChange={close} code={v.code} route={detail.route} />
          <OutOfServiceDialog open={overlay?.kind === 'oos'} onOpenChange={close} vehicle={v} today={today} />
          <ChangeVehicleDialog open={overlay?.kind === 'change'} onOpenChange={close} visit={overlay?.kind === 'change' ? overlay.visit : null} />
          {overlay?.kind === 'substitute' && <SubstituteDialog visit={overlay.visit} open onOpenChange={close} />}
        </>
      )}
    </>
  )
}
