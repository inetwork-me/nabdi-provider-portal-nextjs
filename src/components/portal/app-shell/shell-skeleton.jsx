'use client'

// Shell skeleton: the (app) layout's Suspense fallback while the session loads. Same boxes as the real shell
// (sidebar 256 at ≥1024 / rail 64 below, header 64, content p-8 · p-6 below 1024), DS Skeleton blocks only.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Skeleton } from '@/components/ui/skeleton'

export function ShellSkeleton() {
  const t = useTranslations('shell.header')
  return (
    <div data-slot="shell-skeleton" role="status" aria-busy="true" className="flex min-h-dvh bg-background">
      <span className="sr-only">{t('loading')}</span>
      <div className="sticky top-0 flex h-dvh w-64 shrink-0 flex-col gap-4 self-start border-e border-sidebar-border bg-sidebar p-3 max-lg:hidden">
        <div className="flex items-center gap-2 px-1 py-2">
          <Skeleton className="h-8 w-11" />
          <Skeleton className="size-8" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
        {[4, 3, 3].map((n, g) => (
          <div key={g} className="flex flex-col gap-2">
            <Skeleton className="m-2 h-3 w-20" />
            {Array.from({ length: n }, (_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        ))}
        <Skeleton className="mt-auto h-14 w-full" />
      </div>
      <div className="sticky top-0 flex h-dvh w-16 shrink-0 flex-col items-center gap-4 self-start border-e border-sidebar-border bg-sidebar p-3 lg:hidden">
        <Skeleton className="h-8 w-10" />
        <Skeleton className="size-8" />
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="size-10" />
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-border bg-card px-6 max-md:px-4">
          <Skeleton className="h-4 w-40" />
          <div className="flex-1" />
          <Skeleton className="h-9 w-36 rounded-full" />
          <Skeleton className="h-9 w-[280px] max-lg:hidden" />
          <Skeleton className="h-9 w-24" />
          <Skeleton className="size-9" />
          <Skeleton className="size-8 rounded-full" />
        </div>
        <div className="flex flex-1 flex-col gap-6 p-8 max-lg:p-6 max-md:p-4">
          <Skeleton className="h-9 w-full max-w-md" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    </div>
  )
}
