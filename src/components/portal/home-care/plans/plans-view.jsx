'use client'

// Care plans tab (AR 2026:2517 / EN 2037:9382; 768 2026:3146 / 2037:10240; map §2.3). No stats, no counts.
// Filters row (URL state ?q=&status=; the server filters): Search (fills) · status Select 200 (D11 default «كل الخطط»).
// Cards: 3 per row (2 below 1024), equal height per row; each card is one link (Open plan is its drawn button look, not a
// second control): avatar + patient + condition + status Badge · «الجلسة n من N» + % + 6 px bar (primary · warning when
// paused · success at 100%, fill from the logical start) · Frequency / Practitioner / Next session rows · «افتح الخطة»
// pinned to the bottom start. Paused: the pause note (or «موقفة من …») replaces the next session; done (D12): label
// «خلصت» / "Finished" with the finish date as the value.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Link, usePathname, useRouter } from '@/i18n/navigation'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { SearchInput } from '@/components/nabdi/search-input'
import { PlanStatusBadge } from '@/components/portal/home-care/shared'
import { useModuleClosing } from '@/components/portal/pages/page-context'
import { usePlanFormat } from './format'
import { usePlans } from './overlays'
import { planQuery } from './params'

const BAR = { primary: '', warning: '[&>[data-slot=progress-indicator]]:bg-warning', success: '[&>[data-slot=progress-indicator]]:bg-success' }

/** 6 px bar on a muted track; tone primary | warning | success. */
export function PlanBar({ value, tone = 'primary', label, className }) {
  return <Progress value={value} aria-label={label} className={cn('h-1.5 bg-muted', BAR[tone], className)} />
}

export const barTone = (status, pct) => (status === 'paused' ? 'warning' : pct >= 100 ? 'success' : 'primary')

function Row({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 type-body-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-end type-label-sm text-foreground">{children}</dd>
    </div>
  )
}

export function PlanCard({ row, today }) {
  const t = useTranslations('homeCare')
  const tl = useTranslations('homeCare.plans.list')
  const f = usePlanFormat(today)
  const name = f.name(row.patient?.name)
  const condition = f.name(row.title) || t(`planType.${row.type}`)
  const { n, total, pct } = row.progress
  const done = row.status === 'done'
  let next
  if (done) next = row.finishedAt ? f.day(row.finishedAt.slice(0, 10)) : '—'
  else if (row.status === 'paused') next = row.pauseNote ? f.name(row.pauseNote) : row.pausedAt ? tl('pausedSince', { date: f.day(row.pausedAt.slice(0, 10)) }) : t('planStatus.paused')
  else next = row.next ? f.when(row.next.date, row.next.time) : tl('noNext')
  return (
    <Link
      href={`/home-care/plans/${row.id}`}
      aria-label={tl('openLabel', { name, plan: condition })}
      data-plan={row.id}
      className="group block h-full rounded-xl outline-none transition-shadow hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <Card className="h-full gap-3.5 md:p-6 lg:min-h-[323px]">
        <div className="flex items-start gap-3">
          <Avatar className="size-10 text-sm" aria-hidden="true">
            <AvatarFallback className="bg-primary/10 font-medium text-primary">{f.name(row.patient?.initials)}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="type-label text-foreground">{name}</span>
            <span className="truncate type-caption text-muted-foreground">{condition}</span>
          </div>
          <PlanStatusBadge status={row.status} className="mt-1 shrink-0" />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <span className="type-label-sm text-foreground">{tl('progress', { n, total })}</span>
            <span className="type-caption text-muted-foreground tabular-nums">{f.pct(pct)}</span>
          </div>
          <PlanBar value={pct} tone={barTone(row.status, pct)} label={tl('progress', { n, total })} />
        </div>
        <dl className="flex flex-col gap-3">
          <Row label={tl('frequency')}>{t(`frequency.${row.frequency}`)}</Row>
          <Row label={tl('practitioner')}>{f.name(row.practitioner?.name)}</Row>
          <Row label={done ? tl('finished') : tl('next')}>{next}</Row>
        </dl>
        <span aria-hidden="true" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'mt-auto self-start group-hover:bg-accent')}>
          {tl('open')}
        </span>
      </Card>
    </Link>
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

/** data: plansFor(); filters: parsePlanParams(); today: formOptions().today. */
export function PlansView({ data, filters, today }) {
  const t = useTranslations('homeCare')
  const tl = useTranslations('homeCare.plans.list')
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = React.useTransition()
  const [draft, setDraft] = React.useState(null)
  const timer = React.useRef(null)
  React.useEffect(() => () => clearTimeout(timer.current), [])

  const go = (next, { replace = false } = {}) => {
    const qs = planQuery({ ...filters, ...next })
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
    go({ q: '', status: 'all' })
  }

  if (data.counts.all === 0) return <PlansEmpty />

  return (
    <div className={cn('flex min-w-0 flex-col gap-6 transition-opacity', pending && 'opacity-60')} aria-busy={pending || undefined}>
      <div className="flex items-center gap-3">
        <SearchInput data-tour="plans-search" className="min-w-0 flex-1" shortcut={false} value={draft ?? filters.q} onChange={onSearch} placeholder={tl('search')} aria-label={tl('search')} />
        <FilterSelect
          tour="plans-status"
          label={tl('statusLabel')}
          value={filters.status}
          onValueChange={(v) => go({ status: v })}
          options={data.statuses.map((s) => ({ value: s, label: t(`planFilter.${s}`) }))}
          className="w-[160px] shrink-0 lg:w-[200px]"
        />
      </div>
      {data.rows.length ? (
        <ul aria-label={tl('gridLabel')} className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.rows.map((row, i) => (
            <li key={row.id} data-tour={i === 0 ? 'plan-card' : undefined} className="min-w-0">
              <PlanCard row={row} today={today} />
            </li>
          ))}
        </ul>
      ) : (
        <Card className="items-center justify-center px-6 py-12">
          <Empty
            icon="search-normal-1"
            title={tl('noResults.title')}
            description={tl('noResults.body')}
            action={
              <Button variant="outline" onClick={reset}>
                <Icon name="refresh" size={16} />
                {tl('noResults.action')}
              </Button>
            }
          />
        </Card>
      )}
    </div>
  )
}

/** No plans at all (not drawn): DS Empty + «خطة جديدة». */
export function PlansEmpty() {
  const th = useTranslations('homeCare')
  const tl = useTranslations('homeCare.plans.list')
  const tc = useTranslations('common.errors')
  const plans = usePlans()
  const label = tl('empty.action')
  // Wave 6 review M3: Home care «closing down» for the branch → no new plans (tooltip homeCare.closingTip).
  const closingTip = useModuleClosing('home-care') ? th('closingTip') : null
  const blocked = closingTip ?? (plans.canCreate ? null : tc('forbidden'))
  return (
    <Card className="items-center justify-center px-6 py-16">
      <Empty
        icon="health"
        title={tl('empty.title')}
        description={tl('empty.body')}
        className="max-w-[420px]"
        action={
          !blocked ? (
            <Button onClick={() => plans.openNew()}>
              <Icon name="add" size={16} />
              {label}
            </Button>
          ) : (
            <SimpleTooltip label={blocked}>
              <span tabIndex={0} role="button" aria-disabled="true" aria-label={`${label}. ${blocked}`} className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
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
