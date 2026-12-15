'use client'

// Loading skeletons for builder A's tabs (WAVE2_MAP §4) + the dev `?state=loading|empty|error` switch kept from the
// Wave 1 ModulePage, so the designed states stay reviewable without changing data.
import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Card } from '@/components/ui/card'
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton'
import { ModuleEmpty } from '@/components/portal/pages/states'

function Status({ children }) {
  const t = useTranslations('common.states')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4">
      <span className="sr-only">{t('loading')}</span>
      {children}
    </div>
  )
}

function Kpis() {
  return (
    <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4">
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

function CardSk() {
  return (
    <Card className="gap-4 md:p-5">
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 shrink-0 rounded-full" />
        <SkeletonLines className="flex-1" />
      </div>
      <Skeleton className="h-px w-full" />
      <SkeletonLines />
      <SkeletonLines />
      <div className="flex gap-3">
        <Skeleton className="h-9 flex-1" />
        <Skeleton className="h-9 flex-1" />
      </div>
    </Card>
  )
}

/** kind: 'requests' | 'list' | 'checkIns' | 'detail'. */
export function BookingsSkeleton({ kind }) {
  if (kind === 'list')
    // List loading (31:11674): one card of 8 rows — avatar + 2 bars at the start, 2 longer bars at the end.
    return (
      <Status>
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="flex h-[73px] items-center gap-3 border-b border-border px-5 last:border-b-0">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="flex w-36 shrink-0 flex-col gap-2">
                <Skeleton className="h-3 w-full rounded-full" />
                <Skeleton className="h-2.5 w-24 rounded-full" />
              </div>
              <div className="ms-auto flex w-full max-w-[528px] flex-col items-end gap-2 max-md:hidden">
                <Skeleton className="h-3 w-full rounded-full" />
                <Skeleton className="h-3 w-[88%] rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </Status>
    )
  if (kind === 'requests')
    return (
      <Status>
        <Skeleton className="h-[78px] w-full rounded-xl" />
        <Kpis />
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <CardSk key={i} />
          ))}
        </div>
      </Status>
    )
  if (kind === 'checkIns')
    return (
      <Status>
        <Kpis />
        <div className="grid gap-4 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex flex-col gap-3 rounded-xl border border-border bg-muted/40 p-4">
              <Skeleton className="h-5 w-32" />
              <CardSk />
              <CardSk />
            </div>
          ))}
        </div>
      </Status>
    )
  return (
    <Status>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-4">
          <CardSk />
          <CardSk />
        </div>
        <div className="flex flex-col gap-4">
          <CardSk />
          <CardSk />
        </div>
      </div>
    </Status>
  )
}

function DevSwitch({ kind, children }) {
  const state = useSearchParams().get('state')
  if (state === 'loading') return <BookingsSkeleton kind={kind} />
  if (state === 'empty' && kind === 'requests') return <ModuleEmpty moduleKey="bookings" />
  if (state === 'error') throw new Error(`[dev] bookings ${kind} error state`)
  return children
}

/** Dev only: `?state=` shows a designed state instead of the body. */
export function DevState({ kind, children }) {
  if (process.env.NODE_ENV === 'production') return children
  return (
    <React.Suspense fallback={children}>
      <DevSwitch kind={kind}>{children}</DevSwitch>
    </React.Suspense>
  )
}
