'use client'

// v1.2 Vehicles tab (B 1440 2068:12687 / EN 2073:15687 · 768 2068:13701 / EN 2073:16814; map §1.A, §2.3).
// Top: crumbs + Home care tabs + «أضف مركبة» (add; 768 round icon) → Add sheet. Stats (4 equal cards: out · covered ·
// need attention · documents due). Filters: search «دوّر برقم المركبة أو اللوحة» + Selects status / type / service
// (service hidden below 1024); URL state ?q=&status=&type=&service= (vehiclesPage filters on the server).
// ≥1024: table Vehicle (Plate + code + type) · Status · Crew today · Services · Today's load · Coverage · ⋯, the row opens
// the vehicle; caption «يعرض 5 من 5 مركبات · فرع العزيزية». Below 1024: cards (2 columns at 768, the odd last one full
// width; 1 column at 390) with «افتح المركبة» + ⋯. Coverage summary «زيارة ناقصها شي» / «بتتأخر ~12 د» opens the coverage
// popover of that vehicle's first gap visit (→ Change vehicle / Substitute). Empty / no results / Error states.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { Icon } from '@/components/icons'
import { Link, usePathname, useRouter } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DataTable } from '@/components/nabdi/data-table'
import { FilterBar, filterChips } from '@/components/nabdi/filter-bar'
import { StatCard } from '@/components/nabdi/stat-card'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import { useRouteTop, useVisibleTabs } from '@/components/portal/pages/route-top'
import { usePageContext } from '@/components/portal/pages/page-context'
import { HomeCareClosingAlert } from '@/components/portal/home-care/shared/closing-alert'
import { LoadBar } from '@/components/portal/load-bar'
import { SubstituteDialog } from '@/components/portal/home-care/visit'
import { ChangeVehicleDialog } from './change-vehicle-dialog'
import { CoveragePopover } from './coverage-popover'
import { CoverageSummaryBadge, VehicleStatusBadge } from './coverage-badge'
import { KitCheckDialog } from './kit-check-dialog'
import { OutOfServiceDialog, useBackInService } from './out-of-service-dialog'
import { CrewStack, ServiceChips, VehicleIdentity } from './parts'
import { VehicleRowMenu } from './vehicle-row-menu'
import { VehicleSheet } from './vehicle-sheet'
import { VehiclesEmpty } from './states'
import { hijriShort } from './format'
import { LtrCodes } from './ltr-codes'

/** Crumbs + tabs + «أضف مركبة» wired to the Add sheet (role / closing-gated by the route spec). */
export function VehiclesTop({ onAdd }) {
  const t = useTranslations('homeCare')
  const top = useRouteTop()
  const { counts } = usePageContext()
  const tabs = useVisibleTabs(top?.module ?? { tabs: [] })
  if (!top) return null
  const { route, crumbs, actions: base, tabLabel } = top
  const primary = base?.primary && { ...base.primary, href: undefined, onClick: onAdd ?? base.primary.onClick }
  return (
    <>
      <PageCrumbs items={crumbs} />
      <TabsRow
        tabs={tabs.map((x) => ({ value: x.value, label: t(x.label), href: x.href, count: x.count && counts?.[x.count] > 0 ? counts[x.count] : undefined }))}
        value={route.tab}
        label={tabLabel}
        actions={primary ? { primary } : null}
      />
      <HomeCareClosingAlert />
    </>
  )
}

function FilterSelect({ value, onValueChange, options, label, className, tour }) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger aria-label={label} className={className} data-tour={tour}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** The coverage summary; with a gap visit it opens the coverage popover. */
function CoverageCell({ row, gap, onChangeVehicle, onChangePractitioner, canChangeVehicle }) {
  const t = useTranslations('homeCare.vehicles')
  const badge = <CoverageSummaryBadge summary={row.summary} />
  if (!gap?.coverage) return badge
  return (
    <CoveragePopover visit={gap} onChangeVehicle={onChangeVehicle} onChangePractitioner={onChangePractitioner} canChangeVehicle={canChangeVehicle}>
      <button
        type="button"
        aria-label={`${t('cols.coverage')} · ${row.code}`}
        aria-haspopup="dialog"
        className="relative z-10 inline-flex max-w-full rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 max-md:min-h-11 max-md:items-center"
        onClick={(e) => e.stopPropagation()}
      >
        {badge}
      </button>
    </CoveragePopover>
  )
}

function Load({ row }) {
  const t = useTranslations('homeCare.vehicles')
  if (!row.load?.count && row.status === 'maintenance') return <span className="type-body-sm text-muted-foreground">—</span>
  return <LoadBar done={row.load.count} capacity={row.load.of || 1} label={t('load', { n: row.load.count, max: row.load.of ?? 0 })} className="w-full max-w-[120px]" />
}

/** data: vehiclesPage(); gaps: { [code]: visitRow } (first gap visit per vehicle, for the popover); today: ISO. */
export function VehiclesView({ data, gaps = {}, today, defaultBranch }) {
  const t = useTranslations('homeCare.vehicles')
  const th = useTranslations('homeCare')
  const tc = useTranslations('common.errors')
  const locale = useLocale()
  const router = useRouter()
  const pathname = usePathname()
  const search = useSearchParams()
  const [pending, startTransition] = React.useTransition()
  const [draft, setDraft] = React.useState(null)
  const timer = React.useRef(null)
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const [overlay, setOverlay] = React.useState(() => (search.get('add') === '1' && data.rights.add ? { kind: 'add' } : null))
  const { back } = useBackInService()

  const go = (next, { replace = false } = {}) => {
    const sp = new URLSearchParams()
    const q = next.q ?? data.q
    const status = next.status ?? data.status
    const type = next.type ?? data.type
    const service = next.service ?? data.serviceId
    if (q) sp.set('q', q)
    if (status && status !== 'all') sp.set('status', status)
    if (type && type !== 'all') sp.set('type', type)
    if (service && service !== 'all') sp.set('service', service)
    const qs = sp.toString()
    const href = qs ? `${pathname}?${qs}` : pathname
    startTransition(() => (replace ? router.replace(href, { scroll: false }) : router.push(href, { scroll: false })))
  }
  const onSearch = (e) => {
    const v = e.target.value
    setDraft(v)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => go({ q: v }, { replace: true }), 300)
  }
  const reset = () => {
    clearTimeout(timer.current)
    setDraft(null)
    go({ q: '', status: 'all', type: 'all', service: 'all' })
  }

  const statusOptions = data.facets.statuses.map((s) => ({ value: s, label: s === 'all' ? t('filters.status') : s === 'maintenance' ? th('vehicle.status.maintenanceShort') : th(`vehicle.status.${s}`) }))
  const typeOptions = data.facets.types.map((s) => ({ value: s, label: s === 'all' ? t('filters.type') : th(`vehicle.type.${s}`) }))
  const serviceOptions = [{ value: 'all', label: t('filters.service') }, ...data.facets.services.map((s) => ({ value: s.id, label: pick(s.name, locale) }))]

  const s = data.stats
  const branchName = pick(data.branch?.name, locale)
  const caption = branchName ? t('caption', { n: data.shown, total: data.total, branch: branchName }) : t('captionAll', { n: data.shown, total: data.total })
  const newest = [...data.rows].sort((a, b) => b.code.localeCompare(a.code, 'en', { numeric: true }))[0]?.code
  const close = (o) => !o && setOverlay(null)
  const current = overlay?.code ? data.rows.find((r) => r.code === overlay.code) : null
  const menuOn = {
    edit: (r) => setOverlay({ kind: 'edit', code: r.code }),
    kitCheck: (r) => setOverlay({ kind: 'kit', code: r.code }),
    outOfService: (r) => setOverlay({ kind: 'oos', code: r.code }),
    backInService: (r) => back(r.code),
  }
  const popoverProps = (r) => ({
    row: r,
    gap: gaps[r.code],
    canChangeVehicle: data.rights.changeVehicle,
    onChangeVehicle: (v) => setOverlay({ kind: 'change', visit: v }),
    onChangePractitioner: (v) => setOverlay({ kind: 'substitute', visit: v }),
  })

  const columns = [
    {
      key: 'vehicle',
      header: t('cols.vehicle'),
      width: 220,
      cell: (r) => (
        <div data-tour={r.code === newest ? 'vehicle-row' : undefined}>
          <VehicleIdentity vehicle={r} />
        </div>
      ),
    },
    { key: 'status', header: t('cols.status'), width: 170, cell: (r) => <VehicleStatusBadge status={r.status} until={r.outOfService?.until} /> },
    { key: 'crew', header: t('cols.crew'), width: 170, align: 'center', cell: (r) => <CrewStack crew={r.crew} align="center" /> },
    { key: 'services', header: t('cols.services'), cell: (r) => <ServiceChips serviceIds={r.serviceIds} extras={r.extras} className="max-w-[200px]" /> },
    { key: 'load', header: t('cols.load'), width: 130, cell: (r) => <Load row={r} /> },
    { key: 'coverage', header: t('cols.coverage'), width: 180, cell: (r) => <CoverageCell {...popoverProps(r)} /> },
  ]
  const filtered = Boolean(data.q) || data.status !== 'all' || data.type !== 'all' || data.serviceId !== 'all'
  const addReason = !data.rights.add ? (data.reasons?.add === 'closing' ? th('closingTip') : tc('forbidden')) : null

  const noResults = (
    <Card className="items-center justify-center border-0 px-6 py-16 shadow-none">
      <Empty
        icon="search-normal-1"
        title={t('noResults.title')}
        description={t('noResults.body')}
        action={
          <Button variant="outline" onClick={reset}>
            <Icon name="refresh" size={16} />
            {t('noResults.action')}
          </Button>
        }
      />
    </Card>
  )

  return (
    <>
      <VehiclesTop onAdd={() => setOverlay({ kind: 'add' })} />
      {data.total === 0 ? (
        <VehiclesEmpty onAdd={() => setOverlay({ kind: 'add' })} addReason={addReason} />
      ) : (
        <div className={cn('flex min-w-0 flex-col gap-6 transition-opacity', pending && 'opacity-60')} aria-busy={pending || undefined}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            <StatCard label={t('stats.out')} icon="car" value={s.out} caption={<LtrCodes text={s.maintenanceCode ? t('stats.outSubMaintenance', { total: s.total, code: s.maintenanceCode }) : t('stats.outSub', { total: s.total })} />} />
            <StatCard label={t('stats.covered')} icon="tick-circle" value={s.covered} caption={t('stats.coveredSub', { total: s.withVehicle })} />
            <StatCard label={t('stats.attention')} icon="danger" value={s.attention} caption={t('stats.attentionSub', { late: s.late, missing: s.kitMissing ?? s.missing })} />
            <StatCard
              label={t('stats.docs')}
              icon="document-text"
              value={s.docsDue}
              caption={
                s.nearestDoc ? (
                  <LtrCodes text={t('stats.docsSub', { doc: t(`stats.doc.${s.nearestDoc.key}`), code: s.nearestDoc.code, date: hijriShort(s.nearestDoc.date, locale) })} />
                ) : (
                  t('stats.docsNone')
                )
              }
            />
          </div>
          <FilterBar
            search={{ value: draft ?? data.q, onChange: onSearch, placeholder: t('filters.search') }}
            controls={[
              <FilterSelect key="status" tour="vehicles-status" label={t('filters.statusLabel')} value={data.status} onValueChange={(v) => go({ status: v })} options={statusOptions} className="w-full md:w-[127px] lg:w-[170px]" />,
              <FilterSelect key="type" tour="vehicles-type" label={t('filters.typeLabel')} value={data.type} onValueChange={(v) => go({ type: v })} options={typeOptions} className="w-full md:w-[127px] lg:w-[170px]" />,
              <FilterSelect key="service" tour="vehicles-service" label={t('filters.serviceLabel')} value={data.serviceId} onValueChange={(v) => go({ service: v })} options={serviceOptions} className="w-full lg:w-[170px]" />,
            ]}
            slotClassNames={['', '', 'max-lg:hidden']}
            chips={filterChips([
              { key: 'status', value: data.status, defaultValue: 'all', options: statusOptions, onRemove: () => go({ status: 'all' }) },
              { key: 'type', value: data.type, defaultValue: 'all', options: typeOptions, onRemove: () => go({ type: 'all' }) },
              { key: 'service', value: data.serviceId, defaultValue: 'all', options: serviceOptions, onRemove: () => go({ service: 'all' }) },
            ])}
            onClearAll={reset}
          />
          {data.rows.length === 0 && filtered ? (
            <Card className="p-0 md:p-0">{noResults}</Card>
          ) : (
            <>
              <div className="max-lg:hidden">
                <DataTable
                  columns={columns}
                  rows={data.rows}
                  getRowKey={(r) => r.code}
                  rowHref={(r) => r.href}
                  rowLabel={(r) => `${r.code} · ${th(`vehicle.type.${r.type}`)}`}
                  rowActions={(r) => <VehicleRowMenu row={r} rights={data.rights} on={menuOn} />}
                  actionsHeader={t('cols.actions')}
                  cellClassName="py-4"
                  caption={t('tableCaption')}
                  footer={<span className="type-caption text-muted-foreground">{caption}</span>}
                />
              </div>
              <div className="flex flex-col gap-3 lg:hidden">
                <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {data.rows.map((r) => (
                    <li key={r.code} className="flex md:last:odd:col-span-2">
                      <Card data-tour={r.code === newest ? 'vehicle-row' : undefined} className="w-full gap-4 p-5">
                        <div className="flex items-start justify-between gap-3">
                          <VehicleIdentity vehicle={r} />
                          <VehicleStatusBadge status={r.status} until={r.outOfService?.until} className="shrink-0" />
                        </div>
                        <CrewStack crew={r.crew} />
                        <ServiceChips serviceIds={r.serviceIds} extras={r.extras} />
                        {r.status !== 'maintenance' && <LoadBar done={r.load.count} capacity={r.load.of || 1} label={t('load', { n: r.load.count, max: r.load.of ?? 0 })} className="w-full" />}
                        <div>
                          <CoverageCell {...popoverProps(r)} />
                        </div>
                        <div className="mt-auto flex items-center gap-2 pt-2">
                          <VehicleRowMenu row={r} rights={data.rights} on={menuOn} className="max-md:size-11" />
                          <Button variant="outline" size="sm" asChild className="max-md:h-11">
                            <Link href={r.href}>{t('card.open')}</Link>
                          </Button>
                        </div>
                      </Card>
                    </li>
                  ))}
                </ul>
                <p className="type-caption text-muted-foreground">{caption}</p>
              </div>
            </>
          )}
        </div>
      )}
      <VehicleSheet mode="add" open={overlay?.kind === 'add'} onOpenChange={close} defaultBranch={defaultBranch} />
      <VehicleSheet mode="edit" open={overlay?.kind === 'edit'} onOpenChange={close} code={overlay?.kind === 'edit' ? overlay.code : undefined} />
      <KitCheckDialog open={overlay?.kind === 'kit'} onOpenChange={close} code={overlay?.kind === 'kit' ? overlay.code : ''} />
      <OutOfServiceDialog open={overlay?.kind === 'oos'} onOpenChange={close} vehicle={overlay?.kind === 'oos' ? current : null} today={today} />
      <ChangeVehicleDialog open={overlay?.kind === 'change'} onOpenChange={close} visit={overlay?.kind === 'change' ? overlay.visit : null} />
      {overlay?.kind === 'substitute' && <SubstituteDialog visit={overlay.visit} open onOpenChange={close} />}
    </>
  )
}
