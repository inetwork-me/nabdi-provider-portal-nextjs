'use client'

// Home care states (AR Loading 2034:4415 / Empty 2034:4951 / Error 2034:5342; EN 2037:15337 / 16042 / 16673; map §2.1).
// Loading: built to the REAL dispatch layout (map flag: the drawn skeleton swaps the columns and draws a table):
//   4 stat skeletons → main (awaiting blocks + list rows) | side 380 (240 map block + 5 avatar rows). Visits tab: filter
//   bar + the table with its real column widths. Empty: DS Empty in one card (home-2, «شوف خطط الرعاية» → Care plans).
// Error: the module Error card (Try again + Contact support) — pages/states.jsx.
// Dev only: `?state=loading|empty|error` shows a designed state instead of the body.
import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ModuleEmpty } from '@/components/portal/pages/states'
import { HomeCareTop } from '../dispatch/home-care-top'

function Status({ children }) {
  const t = useTranslations('common.states')
  return (
    <div role="status" aria-busy="true" className="flex min-w-0 flex-col gap-6">
      <span className="sr-only">{t('loading')}</span>
      {children}
    </div>
  )
}

function StatsSk() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <Card key={i} className="min-h-[146px] gap-3 md:p-5">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-7 w-16" />
          <Skeleton className="mt-auto h-3 w-36" />
        </Card>
      ))}
    </div>
  )
}

function AwaitingSk({ className }) {
  return (
    <Card className={cn('gap-3 md:p-6', className)}>
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="flex flex-col gap-2.5 rounded-lg border border-border p-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-44" />
            </div>
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <Skeleton className="h-14 w-full rounded-md" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-8 w-28" />
          </div>
        </div>
      ))}
    </Card>
  )
}

function ListSk({ className }) {
  return (
    <Card className={cn('gap-0 p-0 md:p-0', className)}>
      <div className="flex items-center justify-between px-5 py-4">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-8 w-24" />
      </div>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 border-t border-border px-5 py-3">
          <Skeleton className="h-4 w-14 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-3 w-2/3" />
          </div>
          <Skeleton className="h-5 w-20 shrink-0 rounded-full" />
        </div>
      ))}
    </Card>
  )
}

function MapSk({ className }) {
  return (
    <Card className={cn('gap-4 md:p-6', className)}>
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-5 w-12 rounded-full" />
      </div>
      <Skeleton className="h-60 w-full rounded-lg" />
      <Skeleton className="h-3 w-56" />
    </Card>
  )
}

function PracSk({ className }) {
  return (
    <Card className={cn('gap-4 md:p-6', className)}>
      <Skeleton className="h-5 w-36" />
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="h-6 w-20 shrink-0" />
          <Skeleton className="h-5 w-14 shrink-0 rounded-full" />
        </div>
      ))}
    </Card>
  )
}

export function DispatchSkeleton() {
  return (
    <Status>
      <StatsSk />
      <div className="flex min-w-0 flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4">
          <AwaitingSk className="max-lg:order-1" />
          <ListSk className="max-lg:order-3" />
        </div>
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4">
          <MapSk className="max-lg:order-2" />
          <PracSk className="max-lg:order-4" />
        </div>
      </div>
    </Status>
  )
}

// Visits table columns: id 110 · when 150 · patient flex · service 180 · practitioner 160 · status 160 · ⋯ 52.
const COLS = [[110, true], [150, true], ['flex'], [180, true], [160, true], [160], [52]]

export function VisitsSkeleton() {
  return (
    <Status>
      <div className="flex gap-3">
        <Skeleton className="h-9 flex-1 rounded-md" />
        <Skeleton className="h-9 w-40 rounded-md lg:w-[180px]" />
        <Skeleton className="h-9 w-40 rounded-md lg:w-[180px]" />
        <Skeleton className="h-9 w-[180px] rounded-md max-lg:hidden" />
      </div>
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className={cn('flex items-center gap-3 border-b border-border px-5 last:border-b-0', i === 0 ? 'h-10 bg-muted/50' : 'h-[71px]')}>
            {COLS.map(([w, lgOnly], c) => (
              <div key={c} className={cn('min-w-0', w === 'flex' ? 'flex-1' : 'shrink-0', lgOnly && 'max-lg:hidden')} style={w === 'flex' ? undefined : { width: w }}>
                {(i > 0 || c < COLS.length - 1) && <Skeleton className={cn('rounded-full', i === 0 ? 'h-3 w-3/4' : c === COLS.length - 1 ? 'size-8 rounded-md' : 'h-3.5 w-3/4')} />}
                {i > 0 && w === 'flex' && <Skeleton className="mt-2 h-2.5 w-1/3 rounded-full" />}
              </div>
            ))}
          </div>
        ))}
      </div>
    </Status>
  )
}

/** Daily dispatch Empty (2034:4951): only the tabs + Auto-assign (disabled: nothing to assign) stay above it. */
export function DispatchEmpty() {
  return <ModuleEmpty moduleKey="home-care" className="max-w-[520px] py-10" />
}

function DevSwitch({ kind, children }) {
  const state = useSearchParams().get('state')
  if (state === 'loading')
    return (
      <>
        <HomeCareTop autoAssign="disabled" />
        {kind === 'visits' ? <VisitsSkeleton /> : <DispatchSkeleton />}
      </>
    )
  if (state === 'empty' && kind === 'dispatch')
    return (
      <>
        <HomeCareTop autoAssign="none" />
        <DispatchEmpty />
      </>
    )
  if (state === 'error') throw new Error(`[dev] home care ${kind} error state`)
  return children
}

/** Dev only: `?state=` shows a designed state instead of the body. kind: 'dispatch' | 'visits'. */
export function HomeCareDevState({ kind, children }) {
  if (process.env.NODE_ENV === 'production') return children
  return (
    <React.Suspense fallback={children}>
      <DevSwitch kind={kind}>{children}</DevSwitch>
    </React.Suspense>
  )
}
