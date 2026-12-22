'use client'

// Daily dispatch tab (AR 1440 2025:54 / 768 2025:1151 / EN 2037:5402 / 2037:6738; map §2.1, 12.3). Data:
// dispatchFor(s) (D3: every number computed). Layout:
//   4 Stat Cards (equal height; 2×2 below 1024): Visits today · Awaiting · Coverage gaps (v1.2, replaces On the way for
//   roles with vehicles; click → Visits ?coverage=gaps) · Late.
// v1.2 (brief §7.4): suggestions name the vehicle («الأقرب: منى القحطاني · HC-01») + «فيها {kit}»; map vehicle pins +
// legend «مركبة»; «المركبات اليوم» card last in the side column (1440) / after Practitioners (768).
//   1440: main column (flex) = Awaiting card + «زيارات اليوم الموزّعة»; side column 380 = Map (240) + «الممارسون اليوم".
//   Columns are independent heights (as drawn). Below 1024 one column: Awaiting → Map → Assigned → Practitioners
//   (the column wrappers become `contents` and the cards take an order).
// Awaiting visit: «عيّنها» assigns the suggestion at once (toast assigned); «اختر ممارس» opens the Assign dialog.
// Assigned rows open the visit; «كل الزيارات» → Visits tab. Practitioner rows open the Practitioners tab sheet
// (?open=<id>, map §1).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Link } from '@/i18n/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { StatCard } from '@/components/nabdi/stat-card'
import { useModuleAction } from '@/hooks/use-module-action'
import { usePageContext } from '@/components/portal/pages/page-context'
import { allowed } from '@/components/portal/pages/route-top'
import { LoadBar, MapPlaceholder, PracStatusBadge, PractitionerCell, VisitStatusBadge } from '@/components/portal/home-care/shared'
import { assignedToast } from './assign-dialog'
import { useHomeCareDispatch } from './provider'
import { km1, ltr, useHomeCareFormat } from './format'
import { VehiclesTodayCard } from './vehicles-today-card'
import { access } from '@/lib/domain/roles'
import { CLOSED_VISIT } from '@/lib/domain/homecare'

function DispatchStats({ kpis, vehicles = false }) {
  const t = useTranslations('homeCare.dispatch.stats')
  const f = useHomeCareFormat()
  const gaps = kpis.gaps ?? { total: 0, missing: 0, late: 0 }
  const items = [
    { key: 'visitsToday', icon: 'routing-2', value: kpis.visitsToday, caption: t('visitsTodaySub', { n: kpis.onShift, m: String(kpis.onShift) }) },
    { key: 'awaiting', icon: 'timer-1', value: kpis.awaiting, caption: kpis.nextAwaitingTime ? t('awaitingSub', { time: f.time(kpis.nextAwaitingTime) }) : t('awaitingNone') },
    vehicles
      ? {
          key: 'gaps',
          icon: 'danger',
          value: gaps.total,
          caption: gaps.total ? t('gapsSub', { missing: String(gaps.missing), late: String(gaps.late) }) : t('gapsNone'),
          href: '/home-care/visits?coverage=gaps',
        }
      : { key: 'onTheWay', icon: 'car', value: kpis.onTheWay, caption: kpis.avgEtaMin != null ? t('onTheWaySub', { n: String(kpis.avgEtaMin) }) : t('onTheWayNone') },
    {
      key: 'late',
      icon: 'danger',
      value: kpis.late,
      caption: kpis.lateTop ? t('lateSub', { name: f.name(kpis.lateTop.practitioner?.name), n: String(kpis.lateTop.lateMin) }) : t('lateNone'),
    },
  ]
  return (
    // §6d 390: one column on phones (2 at 768, 4 at 1440).
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((x) =>
        x.href ? (
          <Link
            key={x.key}
            href={x.href}
            data-tour="dispatch-gaps"
            className="flex rounded-xl outline-none transition-shadow hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50 [&>*]:flex-1"
          >
            <StatCard label={t(x.key)} icon={x.icon} value={String(x.value)} caption={x.caption} />
          </Link>
        ) : (
          <StatCard key={x.key} label={t(x.key)} icon={x.icon} value={String(x.value)} caption={x.caption} />
        ),
      )}
    </div>
  )
}

function CardHead({ title, children, className }) {
  return (
    <div className={cn('flex items-center justify-between gap-3', className)}>
      <h2 className="type-title text-foreground">{title}</h2>
      {children}
    </div>
  )
}

function AwaitingVisit({ row, canDispatch, tour = false }) {
  const t = useTranslations('homeCare')
  const ta = useTranslations('homeCare.dispatch.awaiting')
  const tc = useTranslations('common.errors')
  const f = useHomeCareFormat()
  const hc = useHomeCareDispatch()
  const { run, pending } = useModuleAction('homeCare')
  const s = row.suggestion
  const assign = () =>
    run('assign', { id: row.id, practitionerId: s.practitionerId }, { success: () => assignedToast(t, f, row, s.practitioner) })
  // v1.1 #10 (lead decision 5, Figma 2046:11104): a visit of a branch «closing down» can still be assigned — open visits
  // need a practitioner to finish; only creating is blocked.
  const forbidden = canDispatch ? null : tc('forbidden')
  const assignReason = forbidden ?? (s ? null : ta('noSuggestion'))
  const patient = f.name(row.patient?.name)
  return (
    <li className="flex flex-col gap-2.5 rounded-lg border border-border p-3">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate type-label text-foreground">{patient}</span>
          <span className="truncate type-caption text-muted-foreground">
            {f.name(row.district?.name)} · {f.service(row)}
          </span>
        </div>
        <Badge variant="secondary" tone="soft" className="shrink-0">
          {f.time(row.time)}
        </Badge>
      </div>
      {s ? (
        <div className="flex items-start gap-2 rounded-md bg-primary-soft px-3 py-2.5 text-primary">
          <Icon name="magic-star" size={16} className="mt-0.5 shrink-0" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="type-label-sm">
              {s.vehicle?.code ? ta('suggestVehicle', { name: f.name(s.practitioner?.name), code: ltr(s.vehicle.code) }) : ta('suggest', { name: f.name(s.practitioner?.name) })}
            </span>
            <span className="type-caption">
              {row.kit && s.vehicle?.code
                ? ta('suggestMetaKit', { km: km1(s.km), sex: s.practitioner?.sex ?? 'm', time: f.time(s.freeFrom), kit: f.name(row.kit.short ?? row.kit.name) })
                : ta('suggestMeta', { km: km1(s.km), sex: s.practitioner?.sex ?? 'm', time: f.time(s.freeFrom) })}
            </span>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-2 rounded-md bg-muted px-3 py-2.5 text-muted-foreground">
          <Icon name="info-circle" size={16} className="mt-0.5 shrink-0" />
          <span className="type-body-sm">{ta('noSuggestion')}</span>
        </div>
      )}
      {/* Primary «عيّنها» rightmost in Arabic; in English the primary goes last (portal rule over the drawn EN order). */}
      <div data-tour={tour ? 'dispatch-assign' : undefined} className="flex flex-wrap items-center gap-2 ltr:+flex-row-reverse ltr:justify-end">
        <Gate reason={assignReason} label={`${ta('assign')} · ${patient}`}>
          <Button size="sm" onClick={assign} loading={pending} aria-label={`${ta('assign')} · ${patient}`} disabled={Boolean(assignReason)}>
            {ta('assign')}
          </Button>
        </Gate>
        <Gate reason={forbidden} label={`${ta('choose')} · ${patient}`}>
          <Button size="sm" variant="outline" onClick={() => hc?.openAssign(row)} aria-label={`${ta('choose')} · ${patient}`} disabled={Boolean(forbidden) || pending}>
            {ta('choose')}
          </Button>
        </Gate>
      </div>
    </li>
  )
}

/** Disabled with a reason: the tooltip sits on a focusable wrapper (disabled buttons get no events). */
function Gate({ reason, label, children }) {
  if (!reason) return children
  return (
    <SimpleTooltip label={reason}>
      <span tabIndex={0} role="button" aria-disabled="true" aria-label={`${label}. ${reason}`} className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {React.cloneElement(children, { tabIndex: -1, 'aria-hidden': true })}
      </span>
    </SimpleTooltip>
  )
}

function AwaitingCard({ rows, count, canDispatch, className }) {
  const t = useTranslations('homeCare.dispatch.awaiting')
  return (
    <Card data-tour="dispatch-awaiting" className={cn('gap-3 md:p-6', className)}>
      <CardHead title={t('title')}>
        {count > 0 && (
          <Badge variant="warning" tone="soft">
            {t('count', { n: count, m: String(count) })}
          </Badge>
        )}
      </CardHead>
      {rows.length ? (
        <ul className="flex flex-col gap-3">
          {rows.map((r, i) => (
            <AwaitingVisit key={r.id} row={r} canDispatch={canDispatch} tour={i === 0} />
          ))}
        </ul>
      ) : (
        <p className="flex items-center gap-2 rounded-lg border border-border px-3 py-4 type-body-sm text-muted-foreground">
          <Icon name="tick-circle" size={16} className="text-success" />
          {t('none')}
        </p>
      )}
    </Card>
  )
}

function AssignedCard({ rows, className }) {
  const t = useTranslations('homeCare.dispatch.assigned')
  const f = useHomeCareFormat()
  return (
    <Card data-tour="dispatch-assigned" className={cn('gap-0 overflow-hidden p-0 md:p-0', className)}>
      <CardHead title={t('title')} className="px-5 py-4">
        <Button variant="outline" size="sm" asChild>
          <Link href="/home-care/visits">{t('all')}</Link>
        </Button>
      </CardHead>
      {rows.length ? (
        <ul>
          {rows.map((r) => {
            // Plan sessions read short as drawn: «علاج طبيعي · الجلسة 5 من 12» / "Physio · session 5 of 12".
            const service = r.planId && t.has(`serviceShort.${r.serviceKey}`) ? t(`serviceShort.${r.serviceKey}`) : f.service(r)
            const line2 = [service, r.planId && r.sessionNo ? t('session', { n: String(r.sessionNo), total: String(r.sessionsTotal ?? '–') }) : null, f.name(r.practitioner?.name)].filter(Boolean).join(' · ')
            return (
              <li key={r.id} className="border-t border-border">
                <Link
                  href={`/home-care/visits/${r.id}`}
                  className="flex min-h-11 items-center gap-3 px-5 py-3 outline-none max-sm:flex-wrap max-sm:gap-y-1.5 transition-colors hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/50"
                >
                  <span className="w-16 shrink-0 whitespace-nowrap type-label-sm text-foreground">{f.time(r.time)}</span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate type-label-sm text-foreground">
                      {f.name(r.patient?.name)} · {f.name(r.district?.name)}
                    </span>
                    <span className="truncate type-caption text-muted-foreground">{line2}</span>
                  </span>
                  {/* §6d 390: the status badge moves under the main text (start-aligned with it). */}
                  <span className="flex shrink-0 max-sm:basis-full max-sm:ps-[76px]">
                    {r.display === 'on-the-way' && r.etaMin != null ? (
                      <Badge variant="primary" tone="soft" className="shrink-0">
                        {t('eta', { n: String(r.etaMin) })}
                      </Badge>
                    ) : (
                      <VisitStatusBadge row={r} className="shrink-0" />
                    )}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="border-t border-border px-5 py-6 type-body-sm text-muted-foreground">{t('none')}</p>
      )}
    </Card>
  )
}

function MapCard({ map, className }) {
  const t = useTranslations('homeCare.dispatch.map')
  // Vehicle pins stay purple even when the vehicle runs late (Figma 2025:54 HC-02); lateness reads in the card.
  const pins = map.pins.map(({ key, kind, x, y, label }) => ({ key, kind, x, y, label }))
  // Figma 2025:54 legend (v1.2): بانتظار التوزيع · متأخر · ممارس · مركبة — practitioners without a vehicle keep their pin.
  const legend = map.legend.includes('vehicle') && !map.legend.includes('practitioner') ? map.legend.flatMap((k) => (k === 'vehicle' ? ['practitioner', 'vehicle'] : [k])) : map.legend
  return (
    <Card data-tour="dispatch-map" className={cn('gap-4 md:p-6', className)}>
      <CardHead title={t('title')}>
        <Badge variant="success" tone="soft">
          {t('live')}
        </Badge>
      </CardHead>
      <MapPlaceholder pins={pins} height={240} legend={legend} />
    </Card>
  )
}

function PractitionersCard({ rows, className }) {
  const t = useTranslations('homeCare.dispatch.practitioners')
  const f = useHomeCareFormat()
  const { role } = usePageContext()
  const canOpen = allowed(role, { flow: 'practitioners' })
  return (
    <Card data-tour="dispatch-practitioners" className={cn('gap-4 md:p-6', className)}>
      <CardHead title={t('title')} />
      {rows.length ? (
        <ul className="flex flex-col gap-1">
          {rows.map((p) => {
            const cell = (
              <PractitionerCell
                practitioner={p}
                wrapName
                className="max-sm:flex-wrap max-sm:gap-y-1.5"
                sub={t.has(`profession.${p.profession}`) ? t(`profession.${p.profession}`, { sex: p.sex ?? 'm' }) : undefined}
                trailing={
                  // §6d 390: load + status move under the name (after the 40 avatar + 12 gap).
                  <span className="flex shrink-0 items-center gap-3 max-sm:basis-full max-sm:justify-between max-sm:ps-[52px]">
                    <LoadBar done={p.load.count} capacity={p.load.limit} />
                    <PracStatusBadge status={p.live.key} sex={p.sex} leaveUntil={p.leave?.to} className="shrink-0" />
                  </span>
                }
              />
            )
            return (
              <li key={p.id}>
                {canOpen ? (
                  <Link
                    href={`/home-care/practitioners?open=${p.id}`}
                    aria-label={t('open', { name: f.name(p.name) })}
                    className="-mx-2 block min-h-11 rounded-md px-2 py-1.5 outline-none transition-colors hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {cell}
                  </Link>
                ) : (
                  <div className="py-1.5">{cell}</div>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="type-body-sm text-muted-foreground">{t('none')}</p>
      )}
    </Card>
  )
}

// «زيارات اليوم الموزّعة» as drawn (2025:54, 4 rows): the latest closed visit (done / not home) leads, then the open
// ones by time (fewer open → more of the latest closed); capped at 4 rows, «كل الزيارات» opens the rest. Rows stay in time order as drawn.
const ASSIGNED_ROWS = 4
function assignedWindow(rows) {
  const closed = rows.filter((r) => CLOSED_VISIT.includes(r.status))
  const open = rows.filter((r) => !CLOSED_VISIT.includes(r.status))
  const nOpen = Math.min(open.length, ASSIGNED_ROWS - Math.min(1, closed.length))
  const nClosed = Math.min(closed.length, ASSIGNED_ROWS - nOpen)
  return [...(nClosed ? closed.slice(-nClosed) : []), ...open.slice(0, nOpen)]
}

export function DispatchView({ data }) {
  const { role } = usePageContext()
  const canDispatch = allowed(role, { flow: 'dispatch' })
  // v1.2: vehicle UI only for roles with full vehicle access (admin, coordinator); others keep the v1.1 screen.
  const vehicles = (role === undefined || access(role, 'vehicle-kit-check') === 'full') && Array.isArray(data.vehicles) && data.map.legend.includes('vehicle')
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <DispatchStats kpis={data.kpis} vehicles={vehicles} />
      <div className="flex min-w-0 flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4">
          <AwaitingCard rows={data.awaiting} count={data.kpis.awaiting} canDispatch={canDispatch} className="max-lg:order-1" />
          <AssignedCard rows={assignedWindow(data.assigned)} className="max-lg:order-3" />
        </div>
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4">
          <MapCard map={data.map} className="max-lg:order-2" />
          <PractitionersCard rows={data.practitioners} className="max-lg:order-4" />
          {vehicles && <VehiclesTodayCard rows={data.vehicles} className="max-lg:order-5" />}
        </div>
      </div>
    </div>
  )
}
