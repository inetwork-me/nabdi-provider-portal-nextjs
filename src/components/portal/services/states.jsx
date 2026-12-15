'use client'

// Services loading skeletons (map §4.2: mirror the real layout; the drawn 2022:3437 bars overflow their cells, so the
// bars here are sized to the cells) + the dev `?state=loading|empty|error` switch (states show only «أضف خدمة»).
import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ServicesTop } from './services-top'
import { ServicesEmpty } from './catalog-view'

function Status({ children }) {
  const t = useTranslations('common.states')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-6">
      <span className="sr-only">{t('loading')}</span>
      {children}
    </div>
  )
}

function Kpis() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <Card key={i} className="min-h-[166px] gap-3 md:p-5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-16" />
          <Skeleton className="mt-auto h-3 w-32" />
        </Card>
      ))}
    </div>
  )
}

function Filters() {
  return (
    <div className="flex gap-3">
      <Skeleton className="h-9 flex-1 rounded-md" />
      <Skeleton className="h-9 w-40 rounded-md lg:w-[200px]" />
      <Skeleton className="h-9 w-40 rounded-md lg:w-[200px]" />
    </div>
  )
}

/** Table rows with the real column widths (cols: [width | 'flex', hideBelowLg]). */
function TableSk({ rows = 8, cols }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      {Array.from({ length: rows + 1 }, (_, i) => (
        <div key={i} className={cn('flex items-center gap-4 border-b border-border px-5 last:border-b-0', i === 0 ? 'h-10 bg-muted/50' : 'h-[71px]')}>
          {cols.map(([w, lgOnly], c) => (
            <div key={c} className={cn('min-w-0', w === 'flex' ? 'flex-1' : 'shrink-0', lgOnly && 'max-lg:hidden')} style={w === 'flex' ? undefined : { width: w }}>
              <Skeleton className={cn('rounded-full', i === 0 ? 'h-3 w-3/4' : 'h-3.5 w-full')} />
              {i > 0 && w === 'flex' && <Skeleton className="mt-2 h-2.5 w-1/3 rounded-full" />}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

const LIST_COLS = [['flex'], [100, true], [80, true], [100], [110], [40], [32]]
const LOG_COLS = [[150], ['flex'], [220, true], [130, true], [100]]

function CardSk() {
  return (
    <Card className="gap-4 p-6 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
      <Skeleton className="h-3 w-44" />
      <Skeleton className="h-28 w-full rounded-lg" />
      <Skeleton className="h-3 w-2/3" />
      <Skeleton className="h-3 w-1/2" />
      <div className="mt-auto flex justify-end gap-2 pt-4">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-8 w-24" />
      </div>
    </Card>
  )
}

/** kind: 'list' | 'pending' | 'log' | 'detail'. */
export function ServicesSkeleton({ kind }) {
  if (kind === 'pending')
    return (
      <Status>
        <Skeleton className="h-12 w-full rounded-xl" />
        <div className="grid gap-4 lg:grid-cols-3">
          <CardSk />
          <CardSk />
          <CardSk />
        </div>
      </Status>
    )
  if (kind === 'log')
    return (
      <Status>
        <Filters />
        <TableSk rows={7} cols={LOG_COLS} />
      </Status>
    )
  if (kind === 'detail')
    return (
      <Status>
        <Kpis />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex flex-col gap-4">
            <div className="grid gap-4 lg:grid-cols-2">
              <CardSk />
              <CardSk />
            </div>
            <CardSk />
          </div>
          <CardSk />
        </div>
      </Status>
    )
  return (
    <Status>
      <Kpis />
      <Filters />
      <TableSk rows={8} cols={LIST_COLS} />
    </Status>
  )
}

function DevSwitch({ kind, children }) {
  const state = useSearchParams().get('state')
  if (state === 'loading')
    return (
      <>
        <ServicesTop primaryOnly />
        <ServicesSkeleton kind={kind} />
      </>
    )
  if (state === 'empty' && kind === 'list')
    return (
      <>
        <ServicesTop primaryOnly />
        <ServicesEmpty />
      </>
    )
  if (state === 'error') throw new Error(`[dev] services ${kind} error state`)
  return children
}

/** Dev only: `?state=` shows a designed state instead of the body. */
export function ServicesDevState({ kind, children }) {
  if (process.env.NODE_ENV === 'production') return children
  return (
    <React.Suspense fallback={children}>
      <DevSwitch kind={kind}>{children}</DevSwitch>
    </React.Suspense>
  )
}
