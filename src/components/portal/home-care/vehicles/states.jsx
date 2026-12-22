'use client'

// v1.2 Vehicles states (B «Home care · Vehicles · States»): Loading 2071:15407 / EN 2073:20522 (skeletons that keep the
// list layout: 4 stats, filter bar, table rows 1440 / 2-col cards 768), Empty 2071:15922 / 2073:21238 (car icon,
// «لسه ما أضفت مركبات», «أضف أول مركبة» → Add sheet), Error 2071:16275 / 2073:21844 («ما قدرنا نجيب المركبات» +
// «كلّم الدعم» + «جرّب مرة ثانية»). The page top (crumbs + tabs + «أضف مركبة») stays above every state.
// The vehicle page gets the same treatment (VehicleDetailSkeleton / VehicleDetailError; not drawn, same pattern).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { ErrorWithIcon } from '@/components/portal/pages/states'

export function VehiclesSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} className="min-h-[166px] gap-3">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-8 w-12" />
            <Skeleton className="mt-auto h-3 w-36" />
          </Card>
        ))}
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-9 flex-1 rounded-md" />
        <Skeleton className="h-9 w-40 rounded-md max-md:hidden" />
        <Skeleton className="h-9 w-40 rounded-md max-md:hidden" />
        <Skeleton className="h-9 w-40 rounded-md max-lg:hidden" />
      </div>
      <Card className="gap-0 p-0 max-lg:hidden">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-6 border-b border-border px-6 py-5 last:border-b-0">
            <Skeleton className="h-7 w-24" />
            <Skeleton className="h-5 w-16" />
            <Skeleton className="size-9 rounded-full" />
            <Skeleton className="h-5 flex-1" />
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-5 w-28" />
          </div>
        ))}
      </Card>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:hidden">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} className="min-h-[260px] gap-3">
            <Skeleton className="h-7 w-32" />
            <Skeleton className="size-9 rounded-full" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="mt-auto h-9 w-32" />
          </Card>
        ))}
      </div>
    </div>
  )
}

/** Empty (no vehicle at all). onAdd opens the Add sheet; addReason = tooltip when the role / closing blocks it. */
export function VehiclesEmpty({ onAdd, addReason }) {
  const t = useTranslations('homeCare.vehicles.empty')
  const label = t('action')
  const action = addReason ? (
    <SimpleTooltip label={addReason}>
      <span tabIndex={0} role="button" aria-disabled="true" aria-label={`${label}. ${addReason}`} className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <Button disabled tabIndex={-1} aria-hidden="true">
          {label}
        </Button>
      </span>
    </SimpleTooltip>
  ) : (
    <Button onClick={onAdd}>{label}</Button>
  )
  return (
    <Card className="items-center justify-center py-10 md:py-12">
      <Empty icon="car" title={t('title')} description={t('body')} action={action} className="max-w-[440px]" />
    </Card>
  )
}

export function VehiclesError({ retry }) {
  return (
    <PageStack>
      <RouteTop />
      <ErrorWithIcon ns="homeCare.vehicles" onRetry={() => retry?.()} />
    </PageStack>
  )
}

export function VehicleDetailSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <Card className="gap-4">
        <div className="flex items-center gap-4">
          <Skeleton className="h-11 w-40 rounded-md" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3 w-36" />
          </div>
        </div>
        <Skeleton className="h-10 w-72" />
      </Card>
      <Skeleton className="h-14 w-full rounded-xl" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-6">
          <Card className="h-72 gap-3">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </Card>
          <Card className="h-80">
            <Skeleton className="h-full w-full" />
          </Card>
        </div>
        <div className="flex flex-col gap-6">
          <Card className="h-64 gap-3">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </Card>
          <Card className="h-64 gap-3">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-full" />
          </Card>
        </div>
      </div>
    </div>
  )
}

export function VehicleDetailError({ retry }) {
  return (
    <PageStack>
      <RouteTop />
      <ErrorWithIcon ns="homeCare.vehicles.detail" onRetry={() => retry?.()} />
    </PageStack>
  )
}
