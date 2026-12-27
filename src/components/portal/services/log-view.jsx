'use client'

// Change log tab (2019:1748 / EN 2023:7693; 768 2019:2342 / 2023:8435; map §2.8). FilterBar (search · result Select 200
// «كل التغييرات» · period Select 200 «آخر 30 يوم»; a ?service= filter shows as a chip) · log table (When · Service ·
// Change · By · Result badge), each row opens the service (deleted services: no link). No pagination (as drawn).
// Below lg the table becomes a stacked list in one card: service / change / «4 رجب · 10:12 ص · سارة العتيبي», badge at
// the end. «صدّر السجل» (page top) downloads the CSV with the same filters.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Link, usePathname, useRouter } from '@/i18n/navigation'
import { LOG_RESULTS } from '@/lib/domain/services'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DataTable } from '@/components/nabdi/data-table'
import { FilterBar, filterChips } from '@/components/nabdi/filter-bar'
import { LogResultBadge } from './shared/service-badges'
import { useServicesFormat } from './shared/format'
import { LOG_PERIODS, logQuery } from './params'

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

/** rows: logFor rows (+ byPerson); linkable: Set of service ids that still exist; serviceName: the ?service= name. */
export function LogView({ rows, filters, linkable, serviceName }) {
  const t = useTranslations('services')
  const tl = useTranslations('services.log')
  const f = useServicesFormat()
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = React.useTransition()
  const [draft, setDraft] = React.useState(null)
  const timer = React.useRef(null)
  React.useEffect(() => () => clearTimeout(timer.current), [])

  const go = (next, { replace = false } = {}) => {
    const qs = logQuery({ ...filters, ...next })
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
    go({ q: '', result: 'all', days: '30', service: '' })
  }
  // One option list per dropdown, shared by the Select and its chip.
  const resultOptions = [{ value: 'all', label: tl('resultAll') }, ...LOG_RESULTS.map((x) => ({ value: x, label: t(`logResult.${x}`) }))]
  const periodOptions = LOG_PERIODS.map((x) => ({ value: x, label: tl(`period.${x}`) }))
  const chips = [
    ...filterChips([
      { key: 'result', value: filters.result, defaultValue: 'all', options: resultOptions, onRemove: () => go({ result: 'all' }) },
      { key: 'days', value: filters.days, defaultValue: '30', options: periodOptions, onRemove: () => go({ days: '30' }) },
    ]),
    ...(filters.service ? [{ key: 'service', label: serviceName || filters.service, onRemove: () => go({ service: '' }) }] : []),
  ]

  const by = (r) => (r.by === 'nabdi' ? tl('nabdi') : f.name(r.byPerson?.name) || '—')
  const href = (r) => (linkable.includes(r.serviceId) ? `/services/${r.serviceId}` : undefined)

  const columns = [
    { key: 'when', header: tl('cols.when'), width: 190, cell: (r) => <span className="whitespace-nowrap type-body-sm text-foreground">{f.when(r.at)}</span> },
    { key: 'service', header: tl('cols.service'), mobile: 'title', cell: (r) => <span className="type-label-sm text-foreground">{f.name(r.serviceName)}</span> },
    { key: 'change', header: tl('cols.change'), width: 260, cell: (r) => <span className="type-body-sm text-foreground">{f.logChange(r)}</span> },
    { key: 'by', header: tl('cols.by'), width: 170, cell: (r) => <span className="type-body-sm text-muted-foreground">{by(r)}</span> },
    { key: 'result', header: tl('cols.result'), width: 150, mobile: 'status', cell: (r) => <LogResultBadge result={r.result} /> },
  ].map((c) => ({ ...c, className: 'h-12' })) // Figma 2019:2212: log rows ≈ 49 px (one-line cells), not the DS 60.

  const empty = <Empty icon="clipboard-text" title={tl('empty.title')} description={tl('empty.body')} className="max-w-[420px]" />

  return (
    <div className={cn('flex min-w-0 flex-col gap-6 transition-opacity', pending && 'opacity-60')} aria-busy={pending || undefined}>
      <FilterBar
        search={{ value: draft ?? filters.q, onChange: onSearch, placeholder: tl('search') }}
        controls={[
          <FilterSelect
            key="result"
            label={tl('resultLabel')}
            value={filters.result}
            onValueChange={(v) => go({ result: v })}
            tour="log-result"
            options={resultOptions}
            className="w-full md:w-[160px] lg:w-[200px]"
          />,
          <FilterSelect
            key="days"
            label={tl('periodLabel')}
            value={filters.days}
            onValueChange={(v) => go({ days: v })}
            tour="log-period"
            options={periodOptions}
            className="w-full md:w-[160px] lg:w-[200px]"
          />,
        ]}
        onReset={reset}
        chips={chips}
        onClearAll={reset}
      />

      {/* lg+: the table (2019:2212) */}
      <DataTable
        className="max-lg:hidden"
        columns={columns}
        rows={rows}
        rowHref={href}
        rowLabel={(r) => `${f.name(r.serviceName)} · ${f.when(r.at)}`}
        caption={tl('caption')}
        empty={empty}
      />

      {/* below lg: stacked list (2019:2342) */}
      <Card className="gap-0 p-0 md:p-0 lg:hidden">
        {rows.length ? (
          <ul aria-label={tl('caption')}>
            {rows.map((r) => {
              const h = href(r)
              const body = (
                <>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="type-label-sm text-foreground">{f.name(r.serviceName)}</span>
                    <span className="type-body-sm text-foreground">{f.logChange(r)}</span>
                    <span className="type-caption text-muted-foreground">
                      {f.when(r.at)} · {by(r)}
                    </span>
                  </div>
                  <LogResultBadge result={r.result} className="shrink-0" />
                </>
              )
              return (
                <li key={r.id} className="border-b border-border last:border-b-0">
                  {h ? (
                    <Link href={h} className="flex min-h-11 items-center gap-4 px-4 py-4 outline-none hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/50">
                      {body}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-4 px-4 py-4">{body}</div>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          empty
        )}
      </Card>
    </div>
  )
}
