'use client'

// Visits tab (AR 1440 2026:1105 / 768 2026:1942 / EN 2037:7737 / 2037:8683; map §2.2). Data: visitsPage(s, filters)
// (newest first D8, 10 per page, field users = own visits). URL state ?q=&range=&status=&practitioner=&page=.
// Filters: search (flex) · period Select (min 180, grows so "Today and yesterday" isn't cut) · status Select 180 ·
// practitioner Select 180 (dropped below 1024, as drawn; field users never get it). Table card columns:
// Visit ID 110 (primary, LTR) · When 150 · Patient (name + district) · Service 180 · Practitioner 160 (muted «ما تعيّن»
// when unassigned) · Status 160 · ⋯ (row menu). Below 1024 one stacked cell: «patient · district» / «service · when» /
// id, then status + ⋯ (the practitioner isn't drawn at 768). Foot: «يعرض 10 من 31 زيارة» + Pager (computed pages,
// arrows outward — map flags).
// v1.2 (brief §7.5; only with data.rights.vehicles): column «المركبة والتغطية» (after Practitioner, 162) = code + coverage
// badge (CoverageBadge in CoveragePopover; past / cancelled: the code or «—», no badge); filters «كل التغطية» + «كل المركبات»
// after status (?coverage= incl. gaps · ?vehicle= code | none); below 1024 the badge sits under the status badge and the
// meta line ends «· HC-0x». Tour 34 anchor: `visit-coverage` + data-state on the badge trigger.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { usePathname, useRouter } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Empty } from '@/components/ui/empty'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DataTable } from '@/components/nabdi/data-table'
import { FilterBar, filterChips } from '@/components/nabdi/filter-bar'
import { Pager } from '@/components/nabdi/pager'
import { VisitStatusBadge } from '@/components/portal/home-care/shared'
import { ltr, useHomeCareFormat } from '../dispatch/format'
import { VisitRowMenu } from './visit-row-menu'
import { visitsQuery } from './params'
import { useVisitOverlays } from './visit-overlays'
import { useMediaQuery } from '@/hooks/use-media-query'
import { CoverageBadge } from '@/components/portal/home-care/vehicles/coverage-badge'
import { CoveragePopover } from '@/components/portal/home-care/vehicles/coverage-popover'

/** The coverage badge of a visit row (opens the coverage popover when it can be acted on). */
function RowCoverage({ row, canChange, className }) {
  const overlays = useVisitOverlays()
  if (!row.coverage) return null
  const badge = <CoverageBadge coverage={row.coverage} />
  return (
    <span data-tour="visit-coverage" data-state={row.coverage.state} data-visit={row.id} className={cn('relative z-10 inline-flex', className)}>
      <CoveragePopover
        visit={row}
        canChangeVehicle={Boolean(canChange && row.status === 'assigned')}
        onChangeVehicle={() => overlays.changeVehicle(row)}
        onChangePractitioner={() => overlays.substitute(row)}
      >
        <button type="button" className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {badge}
        </button>
      </CoveragePopover>
    </span>
  )
}

function FilterSelect({ value, onValueChange, label, options, className, tour }) {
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

export function VisitsView({ data, filters, today }) {
  const t = useTranslations('homeCare.visits')
  const locale = useLocale()
  const f = useHomeCareFormat()
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = React.useTransition()
  const [draft, setDraft] = React.useState(null)
  const timer = React.useRef(null)
  React.useEffect(() => () => clearTimeout(timer.current), [])

  const go = (next, { replace = false } = {}) => {
    const qs = visitsQuery({ ...filters, page: 1, ...next })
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
    go({ q: '', range: 'today-yesterday', status: 'all', practitioner: 'all', vehicle: 'all', coverage: 'all' })
  }

  const { rows, total, page, pages, facets, own } = data
  const vehicles = Boolean(data.rights?.vehicles)
  const canChangeVehicle = Boolean(data.rights?.changeVehicle)
  // Figma 2026:1942: at 768 the row holds search + 4 Selects with no reset button (chips keep «مسح الكل»).
  const wide = useMediaQuery('(min-width: 1024px)')
  const filtered =
    filters.q || filters.range !== 'today-yesterday' || filters.status !== 'all' || filters.practitioner !== 'all' || (vehicles && (filters.vehicle !== 'all' || filters.coverage !== 'all'))

  const pracCell = (r) =>
    r.practitioner ? (
      <span className="block truncate type-body-sm text-foreground">{f.name(r.practitioner.name)}</span>
    ) : (
      <span className="block truncate type-body-sm text-muted-foreground">{t('unassigned')}</span>
    )

  // Wave 7 tour anchor (tours 18, 19): the first row only. Both layouts carry it; the tour takes the visible one.
  const rowTour = (r) => (r.id === rows[0]?.id ? 'visit-row' : undefined)

  const columns = [
    { key: 'id', header: t('cols.id'), width: 110, hideBelow: 'lg', cell: (r) => <span className="whitespace-nowrap type-label-sm text-primary">{ltr(r.id)}</span> },
    { key: 'when', header: t('cols.when'), width: 150, hideBelow: 'lg', cell: (r) => <span className="whitespace-nowrap type-body-sm text-foreground">{f.when(r, today)}</span> },
    {
      key: 'patient',
      header: t('cols.patient'),
      mobile: 'title',
      cell: (r) => (
        <>
          <span data-tour={rowTour(r)} className="flex min-w-0 flex-col max-lg:hidden">
            <span className="truncate type-label-sm text-foreground">{f.name(r.patient?.name)}</span>
            <span className="truncate type-caption text-muted-foreground">{f.name(r.district?.name)}</span>
          </span>
          <span data-tour={rowTour(r)} className="flex min-w-0 flex-col gap-0.5 lg:hidden">
            <span className="truncate type-label-sm text-foreground">
              {f.name(r.patient?.name)} · {f.name(r.district?.name)}
            </span>
            <span className="truncate type-caption text-muted-foreground">
              {f.service(r)} · {f.when(r, today)}
              {vehicles && r.vehicleCode ? <> · {ltr(r.vehicleCode)}</> : null}
            </span>
            <span className="type-caption font-medium text-primary">{ltr(r.id)}</span>
          </span>
        </>
      ),
    },
    { key: 'service', header: t('cols.service'), width: 180, hideBelow: 'lg', cell: (r) => <span className="block truncate type-body-sm text-foreground">{f.service(r)}</span> },
    { key: 'practitioner', header: t('cols.practitioner'), width: 160, hideBelow: 'lg', cell: pracCell },
    vehicles && {
      key: 'vehicle',
      header: t('cols.vehicle'),
      width: 162,
      hideBelow: 'lg',
      cell: (r) => (
        <span className="flex min-w-0 flex-col items-start gap-1">
          <span className="type-body-sm text-foreground">{r.vehicleCode ? ltr(r.vehicleCode) : '—'}</span>
          <RowCoverage row={r} canChange={canChangeVehicle} />
        </span>
      ),
    },
    {
      key: 'status',
      header: t('cols.status'),
      width: vehicles ? 150 : 160,
      mobile: 'status',
      cell: (r) =>
        vehicles && r.coverage ? (
          <span className="flex flex-col items-start gap-1.5">
            <VisitStatusBadge row={r} />
            <RowCoverage row={r} canChange={canChangeVehicle} className="lg:hidden" />
          </span>
        ) : (
          <VisitStatusBadge row={r} />
        ),
    },
  ].filter(Boolean)

  // One option list per dropdown, shared by the Select and its chip.
  const rangeOptions = facets.ranges.map((r) => ({ value: r, label: t(`range.${r}`) }))
  const statusOptions = facets.statuses.map((s) => ({ value: s, label: s === 'all' ? t('statusAll') : t(`statusFilter.${s}`) }))
  const practitionerOptions = [{ value: 'all', label: t('practitionerAll') }, ...facets.practitioners.map((p) => ({ value: p.id, label: f.name(p.name) }))]
  const coverageOptions = [
    { value: 'all', label: t('coverageAll') },
    ...['gaps', ...(facets.coverage ?? []).filter((c) => c !== 'all')].map((c) => ({ value: c, label: t(`coverageFilter.${c}`) })),
  ]
  const vehicleOptions = [
    { value: 'all', label: t('vehicleAll') },
    ...(facets.vehicles ?? []).map((v) => ({ value: v.code, label: v.code })),
    { value: 'none', label: t('vehicleNone') },
  ]
  const chips = filterChips([
    { key: 'range', value: filters.range, defaultValue: 'today-yesterday', options: rangeOptions, onRemove: () => go({ range: 'today-yesterday' }) },
    { key: 'status', value: filters.status, defaultValue: 'all', options: statusOptions, onRemove: () => go({ status: 'all' }) },
    { key: 'practitioner', value: filters.practitioner, defaultValue: 'all', options: practitionerOptions, onRemove: () => go({ practitioner: 'all' }) },
    ...(vehicles
      ? [
          { key: 'coverage', value: filters.coverage, defaultValue: 'all', options: coverageOptions, onRemove: () => go({ coverage: 'all' }) },
          { key: 'vehicle', value: filters.vehicle, defaultValue: 'all', options: vehicleOptions, onRemove: () => go({ vehicle: 'all' }) },
        ]
      : []),
  ])

  const controls = [
    <FilterSelect
      key="range"
      tour="visits-range"
      label={t('rangeLabel')}
      value={filters.range}
      onValueChange={(v) => go({ range: v })}
      options={rangeOptions}
      className={vehicles ? 'w-full md:w-[120px] lg:w-[150px]' : 'w-full md:w-auto md:min-w-[150px] lg:min-w-[180px]'}
    />,
    <FilterSelect
      key="status"
      tour="visits-status"
      label={t('statusLabel')}
      value={filters.status}
      onValueChange={(v) => go({ status: v })}
      options={statusOptions}
      className={vehicles ? 'w-full md:w-[120px] lg:w-[150px]' : 'w-full md:w-[150px] lg:w-[180px]'}
    />,
  ]
  const practitionerSelect =
    !own && facets.practitioners.length ? (
      <FilterSelect
        key="practitioner"
        tour="visits-practitioner"
        label={t('practitionerLabel')}
        value={filters.practitioner}
        onValueChange={(v) => go({ practitioner: v })}
        options={practitionerOptions}
        className={vehicles ? 'w-full lg:w-[150px]' : 'w-full lg:w-[180px]'}
      />
    ) : null
  if (vehicles) {
    // Figma 2026:1105: search · period · status · coverage · vehicles · practitioners (practitioners dropped below 1024).
    // The Filter Bar holds 4 slots, so vehicles + practitioners share the last one.
    controls.push(
      <FilterSelect
        key="coverage"
        tour="visits-coverage"
        label={t('coverageLabel')}
        value={filters.coverage}
        onValueChange={(v) => go({ coverage: v })}
        options={coverageOptions}
        className="w-full md:w-[120px] lg:w-[150px]"
      />,
      <div key="vehicle" className="flex flex-col gap-3 md:flex-row md:gap-2">
        <FilterSelect
          tour="visits-vehicle"
          label={t('vehicleLabel')}
          value={filters.vehicle}
          onValueChange={(v) => go({ vehicle: v })}
          options={vehicleOptions}
          className="w-full md:w-[120px] lg:w-[150px]"
        />
        {practitionerSelect && <div className="max-lg:hidden">{practitionerSelect}</div>}
      </div>,
    )
  } else if (practitionerSelect) {
    controls.push(practitionerSelect)
  }

  return (
    <div className={cn('flex min-w-0 flex-col gap-6 transition-opacity', pending && 'opacity-60')} aria-busy={pending || undefined}>
      <FilterBar
        search={{ value: draft ?? filters.q, onChange: onSearch, placeholder: t('search') }}
        controls={controls}
        slotClassNames={vehicles ? [] : [undefined, undefined, 'max-lg:hidden']}
        onReset={vehicles && !wide ? undefined : reset}
        searchRowBelowLg={vehicles && locale === 'en'}
        chips={chips}
        onClearAll={reset}
      />
      <DataTable
        columns={columns}
        rows={rows}
        rowHref={(r) => `/home-care/visits/${r.id}`}
        rowLabel={(r) => `${r.id} · ${f.name(r.patient?.name)}`}
        rowActions={(r) => <VisitRowMenu row={r} vehicles={vehicles} tour={r.id === rows[0]?.id} />}
        actionsHeader={t('cols.actions')}
        headerHideBelow="lg"
        cellClassName="h-[71px] max-lg:h-20 max-lg:py-2"
        caption={t('caption')}
        className="[&>div:first-child]:rounded-xl [&>div:first-child]:shadow-sm"
        empty={
          own && !filtered ? (
            <Empty icon="routing-2" title={t('ownEmpty.title')} description={t('ownEmpty.body')} />
          ) : (
            <Empty
              icon="search-normal-1"
              title={t('noResults.title')}
              description={t('noResults.body')}
              action={
                filtered ? (
                  <Button variant="outline" onClick={reset}>
                    <Icon name="refresh" size={16} />
                    {t('noResults.action')}
                  </Button>
                ) : undefined
              }
            />
          )
        }
        footer={
          total > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="type-caption text-muted-foreground">{t('showing', { shown: String(rows.length), total, m: String(total) })}</span>
              {pages > 1 && <Pager variant="default" className="mx-0 w-auto" page={page} pageCount={pages} onPageChange={(p) => go({ page: p })} />}
            </div>
          ) : undefined
        }
      />
    </div>
  )
}
