'use client'

// Calendar loading (map §4 suggestion): toolbar bars + a grid card with skeleton blocks, same footprint as the grid.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Skeleton } from '@/components/ui/skeleton'

const BLOCKS = [
  [0, 64, 24], [0, 176, 24], [1, 120, 38], [1, 232, 38], [2, 148, 24], [2, 288, 24], [3, 64, 38], [3, 400, 38],
]

export function CalendarSkeleton() {
  const t = useTranslations('bookings.calendar')
  return (
    <div role="status" className="flex min-w-0 flex-col gap-6">
      <span className="sr-only">{t('loading')}</span>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Skeleton className="size-8" />
          <Skeleton className="h-8 w-16" />
          <Skeleton className="size-8" />
          <Skeleton className="ms-2 h-5 w-64" />
        </div>
        <Skeleton className="h-9 w-40 max-md:hidden" />
        <Skeleton className="h-9 w-44" />
      </div>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="grid h-16 grid-cols-[56px_repeat(4,1fr)] border-b border-border">
          <span />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col items-center justify-center gap-1.5 border-s border-border">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-2.5 w-16" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-[56px_repeat(4,1fr)]" style={{ height: 616 }}>
          <span />
          {[0, 1, 2, 3].map((c) => (
            <div key={c} className="relative border-s border-border">
              {BLOCKS.filter(([col]) => col === c).map(([, top, h]) => (
                <Skeleton key={top} className="absolute inset-x-1" style={{ top, height: h }} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
