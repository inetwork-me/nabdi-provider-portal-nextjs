'use client'

// Invoices tab (AR 1440 2004:1047 / 768 2004:2340 / EN 2011:7350 / 2011:8414; map §2.2). Data: invoicesPage(s, filters)
// (newest first = number order D10, 10 per page). URL state ?q=&range=&status=&method=&page=.
//   ZATCA note: Info Alert, one line.
//   Filters: search (flex) · period Select «آخر 7 أيام» · status «كل الحالات» · method «كل طرق الدفع» (dropped below
//   1024 as drawn, D15 — logged).
//   Table card (≥ 1024): Invoice no. 130 (primary, LTR) · Patient (name + service caption) · Date 130 · Amount 110
//   (number only; SAR in the head) · Payment 110 (Outline badge) · Status 130 (Soft badge) · Sent to patient 120 (muted
//   «ما انرسلت») · actions (send + ⋯). Every row links to the invoice.
//   768: no head; patient block (name / «service · 4 رجب · 10:00 ص» / id) · amount + method caption · status · actions.
//   Foot: «يعرض 10 من 486 فاتورة» + Pager (page 1 first, last page computed — map §12.2).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { usePathname, useRouter } from '@/i18n/navigation'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Empty } from '@/components/ui/empty'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DataTable } from '@/components/nabdi/data-table'
import { FilterBar, filterChips } from '@/components/nabdi/filter-bar'
import { Pager } from '@/components/nabdi/pager'
import { InvoiceStatusBadge, MethodBadge, MoneyCell } from '@/components/portal/finance/shared'
import { DEFAULT_RANGE, INVOICE_METHODS, INVOICE_STATUSES, invoicesQuery } from './params'
import { ltr, useFinanceFormat } from './format'
import { InvoiceRowActions } from './row-actions'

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

export function InvoicesView({ data, filters, rights }) {
  const t = useTranslations('finance.invoices')
  const ts = useTranslations('finance.invoiceStatus')
  const tm = useTranslations('finance.methods')
  const f = useFinanceFormat()
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = React.useTransition()
  const [draft, setDraft] = React.useState(null)
  const timer = React.useRef(null)
  React.useEffect(() => () => clearTimeout(timer.current), [])

  const go = (next, { replace = false } = {}) => {
    const qs = invoicesQuery({ ...filters, page: 1, ...next })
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
    go({ q: '', range: DEFAULT_RANGE, status: 'all', method: 'all' })
  }

  const { rows, total, page, pages } = data
  const filtered = Boolean(filters.q) || filters.range !== DEFAULT_RANGE || filters.status !== 'all' || filters.method !== 'all'
  const service = (r) => (r.service ? f.name(r.service) : t('services', { n: r.lineCount }))
  const sent = (r) => {
    const keys = r.sends.flatMap((s) => s.channels)
    return keys.length ? (
      <span className="block truncate type-body-sm text-foreground">{f.channels(keys, { short: true })}</span>
    ) : (
      <span className="block truncate type-body-sm text-muted-foreground">{t('notSent')}</span>
    )
  }

  // Wave 7 tour anchors (tour 23): the first row only. Both layouts carry them; the tour takes the visible one.
  const firstId = rows[0]?.id
  const columns = [
    { key: 'id', header: t('cols.id'), width: 130, hideBelow: 'lg', cell: (r) => <span className="whitespace-nowrap type-label-sm text-primary">{ltr(r.id)}</span> },
    {
      key: 'patient',
      header: t('cols.patient'),
      mobile: 'title',
      cell: (r) => (
        <>
          <span data-tour={r.id === firstId ? 'invoice-row' : undefined} className="flex min-w-0 flex-col gap-0.5 max-lg:hidden">
            <span className="truncate type-label-sm text-foreground">{f.name(r.patient?.name)}</span>
            <span className="truncate type-caption text-muted-foreground">{service(r)}</span>
          </span>
          <span data-tour={r.id === firstId ? 'invoice-row' : undefined} className="flex min-w-0 flex-col gap-0.5 lg:hidden">
            <span className="truncate type-label-sm text-foreground">{f.name(r.patient?.name)}</span>
            <span className="truncate type-caption text-muted-foreground">
              {service(r)} · {f.when(r.issuedAt)}
            </span>
            <span className="type-label-sm text-primary">{ltr(r.id)}</span>
          </span>
        </>
      ),
    },
    { key: 'date', header: t('cols.date'), width: 130, hideBelow: 'lg', cell: (r) => <span className="whitespace-nowrap type-body-sm text-foreground">{f.when(r.issuedAt)}</span> },
    {
      key: 'amount',
      header: t('cols.amount'),
      width: 110,
      mobile: 'amount',
      cell: (r) => (
        <span className="flex flex-col gap-0.5">
          <MoneyCell halalas={r.totalHalalas} currency={false} className="type-body-sm text-foreground" />
          {r.method && (
            <span className="type-caption text-muted-foreground lg:hidden">
              <bdi>{tm(r.method)}</bdi>
            </span>
          )}
        </span>
      ),
    },
    { key: 'method', header: t('cols.method'), width: 110, hideBelow: 'lg', cell: (r) => <MethodBadge method={r.method} /> },
    { key: 'status', header: t('cols.status'), width: 130, mobile: 'status', cell: (r) => <InvoiceStatusBadge status={r.status} /> },
    { key: 'sent', header: t('cols.sent'), width: 120, hideBelow: 'lg', cell: sent },
  ]

  // One option list per dropdown, shared by the Select and its chip.
  const rangeOptions = data.filters.ranges.map((r) => ({ value: r, label: t(`range.${r}`) }))
  const statusOptions = INVOICE_STATUSES.map((s) => ({ value: s, label: s === 'all' ? t('statusAll') : ts(s) }))
  const methodOptions = INVOICE_METHODS.map((m) => ({ value: m, label: m === 'all' ? t('methodAll') : tm(m) }))
  const chips = filterChips([
    { key: 'range', value: filters.range, defaultValue: DEFAULT_RANGE, options: rangeOptions, onRemove: () => go({ range: DEFAULT_RANGE }) },
    { key: 'status', value: filters.status, defaultValue: 'all', options: statusOptions, onRemove: () => go({ status: 'all' }) },
    { key: 'method', value: filters.method, defaultValue: 'all', options: methodOptions, onRemove: () => go({ method: 'all' }) },
  ])

  const controls = [
    <FilterSelect
      key="range"
      tour="invoices-range"
      label={t('rangeLabel')}
      value={filters.range}
      onValueChange={(v) => go({ range: v })}
      options={rangeOptions}
      className="w-full"
    />,
    <FilterSelect
      key="status"
      tour="invoices-status"
      label={t('statusLabel')}
      value={filters.status}
      onValueChange={(v) => go({ status: v })}
      options={statusOptions}
      className="w-full"
    />,
    <FilterSelect
      key="method"
      tour="invoices-method"
      label={t('methodLabel')}
      value={filters.method}
      onValueChange={(v) => go({ method: v })}
      options={methodOptions}
      className="w-full"
    />,
  ]

  return (
    <div className={cn('flex min-w-0 flex-col gap-6 transition-opacity', pending && 'opacity-60')} aria-busy={pending || undefined}>
      <Alert variant="info">
        <AlertTitle className="whitespace-normal">{t('zatcaNote')}</AlertTitle>
      </Alert>
      <FilterBar
        search={{ value: draft ?? filters.q, onChange: onSearch, placeholder: t('search') }}
        controls={controls}
        slotClassNames={['md:w-[150px] lg:w-[180px]', 'md:w-[150px] lg:w-[180px]', 'max-lg:hidden lg:w-[180px]']}
        onReset={reset}
        chips={chips}
        onClearAll={reset}
      />
      <DataTable
        columns={columns}
        rows={rows}
        rowHref={(r) => `/finance/invoices/${r.id}`}
        rowLabel={(r) => `${r.id} · ${f.name(r.patient?.name)}`}
        rowActions={(r) => <InvoiceRowActions row={r} rights={rights} tour={r.id === firstId ? 'invoice-actions' : undefined} />}
        actionsHeader={t('cols.actions')}
        headerHideBelow="lg"
        cellClassName="h-[71px] max-lg:h-[93px] max-lg:py-2"
        caption={t('caption')}
        className="[&>div:first-child]:rounded-xl [&>div:first-child]:shadow-sm"
        empty={
          filtered ? (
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
          ) : (
            <Empty icon="receipt-2" title={t('empty.title')} description={t('empty.body')} />
          )
        }
        footer={
          total > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="type-caption text-muted-foreground">{t('showing', { shown: String(rows.length), total: String(total) })}</span>
              {pages > 1 && <Pager variant="default" className="mx-0 w-auto" page={page} pageCount={pages} onPageChange={(p) => go({ page: p })} />}
            </div>
          ) : undefined
        }
      />
    </div>
  )
}
