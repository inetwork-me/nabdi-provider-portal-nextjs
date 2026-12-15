'use client'

// Care plans loading skeletons (mirror the real layouts: filters + 6 equal cards; 4 stats + sessions | goals, patient).
import { useTranslations } from 'next-intl'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

function Status({ children }) {
  const t = useTranslations('common.states')
  return (
    <div role="status" aria-busy="true" className="flex min-w-0 flex-col gap-6">
      <span className="sr-only">{t('loading')}</span>
      {children}
    </div>
  )
}

export function PlansSkeleton() {
  return (
    <Status>
      <div className="flex gap-3">
        <Skeleton className="h-9 flex-1 rounded-md" />
        <Skeleton className="h-9 w-40 rounded-md lg:w-[200px]" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Card key={i} className="min-h-[323px] gap-3.5 md:p-6">
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-2.5 w-24" />
              </div>
            </div>
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-1.5 w-full rounded-full" />
            {Array.from({ length: 3 }, (_, j) => (
              <div key={j} className="flex justify-between">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-24" />
              </div>
            ))}
            <Skeleton className="mt-auto h-8 w-24 rounded-md" />
          </Card>
        ))}
      </div>
    </Status>
  )
}

export function PlanDetailSkeleton() {
  return (
    <Status>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Card key={i} className="min-h-[166px] gap-3 md:p-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-20" />
            <Skeleton className="mt-auto h-3 w-32" />
          </Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
        <Card className="gap-0 p-0 md:p-0">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="flex items-center gap-3 border-b border-border px-5 py-3 last:border-b-0">
              <Skeleton className="size-8 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-2.5 w-40" />
              </div>
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
          ))}
        </Card>
        <div className="flex flex-col gap-4">
          <Card className="gap-3.5 md:p-6">
            <Skeleton className="h-4 w-28" />
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-1.5 w-full rounded-full" />
            ))}
          </Card>
          <Card className="gap-3 md:p-6">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-full" />
          </Card>
        </div>
      </div>
    </Status>
  )
}
