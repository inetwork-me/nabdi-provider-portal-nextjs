'use client'

// My services tab (2017:54 / EN 2023:3872; 768 2017:1282 / 2023:5281; map §2.6). 4 Stat Cards (equal height; Waiting
// and Declined open Pending review) · FilterBar (search · category Select 200 · visit type Select 200; URL state, the
// server filters and pages: catalogPage, 9 per page) · DataTable (Service + category · Visit type · Duration · Price incl.
// VAT · Status · Visible Switch · ⋯ menu) · «يعرض 9 من 32 خدمة» + Pager · rule note (Alert info).
// Below lg (768 frame): Visit type and Duration columns drop, the duration moves into the sub-line «كشف واستشارة · 15 دقيقة».
// Visible Switch: off → Hide alert (3.13); on → shown at once (no confirm). Disabled while pending / declined (brief §6d),
// and for roles without hide-service (tooltip «ما عندك صلاحية لهالإجراء.»).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Link, usePathname, useRouter } from '@/i18n/navigation'
import { CATEGORIES } from '@/lib/domain/services'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { FilterBar, filterChips } from '@/components/nabdi/filter-bar'
import { Pager } from '@/components/nabdi/pager'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { StatCard } from '@/components/nabdi/stat-card'
import { ServiceStatusBadge, VisitTypeBadge } from './shared/service-badges'
import { useServicesFormat } from './shared/format'
import { useServices } from './overlays'
import { catalogQuery } from './params'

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

/** A Stat Card that opens a tab (focus ring on the whole card). */
function StatLink({ href, label, tour, children }) {
  if (!href) return children
  return (
    <Link href={href} aria-label={label} data-tour={tour} className="block h-full rounded-xl outline-none transition-shadow hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50">
      {children}
    </Link>
  )
}

export function ServiceStats({ stats }) {
  const t = useTranslations('services.catalog.stats')
  const items = [
    { key: 'total', icon: 'category', value: stats.total, caption: t('totalSub', { n: stats.categories, m: String(stats.categories) }) },
    { key: 'visible', icon: 'eye', value: stats.visible, caption: t('visibleSub', { m: String(stats.hidden) }) },
    { key: 'waiting', icon: 'timer-1', value: stats.waiting, caption: t('waitingSub'), href: '/services/pending' },
    { key: 'declined', icon: 'close-circle', value: stats.declined, caption: t('declinedSub'), href: '/services/pending' },
  ]
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((x) => (
        <StatLink key={x.key} href={x.href} label={`${t(x.key)}: ${x.value}`} tour={x.key === 'waiting' ? 'stat-waiting' : undefined}>
          <StatCard label={t(x.key)} icon={x.icon} value={String(x.value)} caption={x.caption} />
        </StatLink>
      ))}
    </div>
  )
}

/** Visible Switch with the role / status gate. */
export function VisibleSwitch({ row, className, tour }) {
  const t = useTranslations('services.catalog')
  const tc = useTranslations('common.errors')
  const svc = useServices()
  const f = useServicesFormat()
  const name = f.name(row.name)
  const on = row.visible !== false
  const statusOk = ['live', 'price-review'].includes(row.status)
  // Server row rights (review S12: the coordinator toggles home services only): rights.toggle = role + status.
  const reason = row.rights?.toggle ? null : statusOk ? tc('forbidden') : t('visibleLocked')
  const sw = (
    <Switch
      size="sm"
      checked={on && statusOk}
      disabled={Boolean(reason)}
      aria-label={t('visibleLabel', { name })}
      // 44 px touch target at 768 (the DS hit area stops at md).
      className="max-lg:after:-inset-y-3! max-lg:after:-inset-x-2!"
      onCheckedChange={(v) => (v ? svc.show(row) : svc.openHide(row))}
    />
  )
  return (
    // flex + items-center: the sm Switch (28×16, 2017:839) sits on the row's vertical centre, not the text baseline.
    <span data-tour={tour} className={cn('relative z-10 flex items-center', className)}>
      {reason ? (
        <SimpleTooltip label={reason}>
          <span tabIndex={0} role="img" aria-label={`${t('visibleLabel', { name })}. ${reason}`} className="inline-flex min-h-11 items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring lg:min-h-0">
            {sw}
          </span>
        </SimpleTooltip>
      ) : (
        sw
      )}
    </span>
  )
}

/** The row ⋯ menu (3.16): Open details · Edit price · Hide (or Show) · View log. */
export function ServiceRowMenu({ row, tour }) {
  const t = useTranslations('services')
  const router = useRouter()
  const svc = useServices()
  const f = useServicesFormat()
  const name = f.name(row.name)
  const live = ['live', 'price-review'].includes(row.status)
  const hidden = row.visible === false
  return (
    <ResponsiveMenu
      title={t('catalog.rowMenu', { name })}
      trigger={
        <Button data-tour={tour} variant="outline" size="icon-sm" aria-label={t('catalog.rowMenu', { name })} className="relative z-10">
          <Icon name="more" size={16} />
        </Button>
      }
      items={[
        { key: 'open', label: t('menu.open'), icon: 'eye', tour: tour ? 'service-menu-open' : undefined, onSelect: () => router.push(`/services/${row.id}`) },
        { key: 'price', label: t('menu.editPrice'), icon: 'edit-2', disabled: !row.rights?.edit || !live, onSelect: () => svc.openPrice(row) },
        hidden
          ? { key: 'show', label: t('menu.show'), icon: 'eye', disabled: !row.rights?.toggle, onSelect: () => svc.show(row) }
          : { key: 'hide', label: t('menu.hide'), icon: 'eye-slash', disabled: !row.rights?.toggle, onSelect: () => svc.openHide(row) },
        { key: 'log', label: t('menu.log'), icon: 'clipboard-text', tour: tour ? 'service-menu-log' : undefined, onSelect: () => router.push(`/services/log?service=${encodeURIComponent(row.id)}&days=all`) },
      ]}
    />
  )
}

export function CatalogView({ data, filters }) {
  const t = useTranslations('services')
  const tl = useTranslations('services.catalog')
  const f = useServicesFormat()
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = React.useTransition()
  const [draft, setDraft] = React.useState(null)
  const timer = React.useRef(null)
  React.useEffect(() => () => clearTimeout(timer.current), [])

  const go = (next, { replace = false } = {}) => {
    const qs = catalogQuery({ ...filters, page: 1, ...next })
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
    go({ q: '', category: 'all', visit: 'all', clinic: '' })
  }

  const { rows, total, page, pages, stats, clinic } = data
  const filtered = filters.q || filters.category !== 'all' || filters.visit !== 'all' || Boolean(clinic)
  // ?clinic= (Settings › Clinics «خدمات العيادة», Q11): no clinic Select is drawn, so the filter shows as a removable chip.
  const categoryOptions = [{ value: 'all', label: tl('filters.categoryAll') }, ...CATEGORIES.map((c) => ({ value: c, label: t(`category.${c}`) }))]
  const visitOptions = [{ value: 'all', label: tl('filters.visitAll') }, { value: 'clinic', label: t('visitType.clinic') }, { value: 'home', label: t('visitType.home') }]
  const chips = [
    ...filterChips([
      { key: 'category', value: filters.category, defaultValue: 'all', options: categoryOptions, onRemove: () => go({ category: 'all' }) },
      { key: 'visit', value: filters.visit, defaultValue: 'all', options: visitOptions, onRemove: () => go({ visit: 'all' }) },
    ]),
    ...(clinic ? [{ key: 'clinic', label: f.name(clinic.name), onRemove: () => go({ clinic: '' }) }] : []),
  ]

  const columns = [
    {
      key: 'service',
      header: tl('cols.service'),
      mobile: 'title',
      cell: (r) => (
        <TwoLine
          value={f.name(r.name)}
          caption={
            <>
              {t(`category.${r.category}`)}
              <span className="lg:hidden"> · {f.minutes(r.durationMin)}</span>
            </>
          }
        />
      ),
    },
    { key: 'visit', header: tl('cols.visitType'), width: 130, hideBelow: 'lg', cell: (r) => <VisitTypeBadge visitType={r.visitType} /> },
    { key: 'duration', header: tl('cols.duration'), width: 110, hideBelow: 'lg', mobile: 'meta', cell: (r) => <span className="whitespace-nowrap type-body-sm text-foreground">{f.minutes(r.durationMin)}</span> },
    { key: 'price', header: tl('cols.price'), width: 130, mobile: 'amount', cell: (r) => <span className="whitespace-nowrap type-label-sm text-foreground tabular-nums">{f.money(r.priceHalalas)}</span> },
    { key: 'status', header: tl('cols.status'), width: 170, mobile: 'status', cell: (r) => <ServiceStatusBadge status={r.status} /> },
    { key: 'visible', header: tl('cols.visible'), width: 64, align: 'center', cell: (r) => <VisibleSwitch row={r} className="justify-center" tour={r.id === rows[0]?.id ? 'service-visible' : undefined} /> },
  ]

  return (
    <div className={cn('flex min-w-0 flex-col gap-6 transition-opacity', pending && 'opacity-60')} aria-busy={pending || undefined}>
      <ServiceStats stats={stats} />
      <FilterBar
        search={{ value: draft ?? filters.q, onChange: onSearch, placeholder: tl('filters.search') }}
        controls={[
          <FilterSelect
            key="category"
            label={tl('filters.categoryLabel')}
            value={filters.category}
            onValueChange={(v) => go({ category: v })}
            tour="service-category"
            options={categoryOptions}
            className="w-full md:w-[160px] lg:w-[200px]"
          />,
          <FilterSelect
            key="visit"
            label={tl('filters.visitLabel')}
            value={filters.visit}
            onValueChange={(v) => go({ visit: v })}
            tour="service-visit-filter"
            options={visitOptions}
            className="w-full md:w-[160px] lg:w-[200px]"
          />,
        ]}
        onReset={reset}
        chips={chips}
        onClearAll={reset}
      />
      <DataTable
        columns={columns}
        rows={rows}
        rowHref={(r) => `/services/${r.id}`}
        rowLabel={(r) => f.name(r.name)}
        rowActions={(r) => <ServiceRowMenu row={r} tour={r.id === rows[0]?.id ? 'service-menu' : undefined} />}
        actionsHeader={tl('cols.actions')}
        caption={tl('caption')}
        empty={
          <Empty
            icon="search-normal-1"
            title={tl('noResults.title')}
            description={tl('noResults.body')}
            action={
              filtered ? (
                <Button variant="outline" onClick={reset}>
                  <Icon name="refresh" size={16} />
                  {tl('noResults.action')}
                </Button>
              ) : undefined
            }
          />
        }
        // Figma 2017:54 / 2023:3872: «يعرض 9 من 32 خدمة» + Pager are the table card's last row (12 regular muted).
        footer={
          total > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="type-caption text-muted-foreground">{tl('showing', { shown: String(rows.length), total: t('units.services', { n: total, m: String(total) }) })}</span>
              {pages > 1 && <Pager variant="default" className="mx-0 w-auto" page={page} pageCount={pages} onPageChange={(p) => go({ page: p })} />}
            </div>
          ) : undefined
        }
      />
      <Alert variant="info">
        <AlertTitle>{tl('note')}</AlertTitle>
      </Alert>
    </div>
  )
}

/** Empty state (2022:3590): DS Empty in a Card; «أضف أول خدمة» opens the Add service sheet. */
export function ServicesEmpty() {
  const t = useTranslations('services')
  const tc = useTranslations('common.errors')
  const svc = useServices()
  const label = t('empty.action')
  return (
    <Card className="items-center justify-center px-6 py-16">
      <Empty
        icon="tag"
        title={t('empty.title')}
        description={t('empty.body')}
        className="max-w-[420px]"
        action={
          svc.canAdd ? (
            <Button onClick={() => svc.openAdd()}>{label}</Button>
          ) : (
            <SimpleTooltip label={tc('forbidden')}>
              <span tabIndex={0} role="button" aria-disabled="true" aria-label={`${label}. ${tc('forbidden')}`} className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Button disabled tabIndex={-1} aria-hidden="true">
                  {label}
                </Button>
              </span>
            </SimpleTooltip>
          )
        }
      />
    </Card>
  )
}
