'use client'

// Loading skeletons of builder B's Finance pages (not drawn; same layout as the loaded screens, DS Skeleton).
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

function Rows({ n = 10, h = 'h-[71px]' }) {
  return (
    <Card className="gap-0 overflow-hidden p-0">
      <Skeleton className="h-11 w-full rounded-none max-lg:hidden" />
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className={`flex items-center gap-4 border-t border-border px-5 ${h}`}>
          <Skeleton className="h-4 w-28" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
      ))}
    </Card>
  )
}

export function InvoicesSkeleton() {
  return (
    <Status>
      <Skeleton className="h-12 w-full rounded-xl" />
      <div className="flex gap-4">
        <Skeleton className="h-9 flex-1" />
        <Skeleton className="h-9 w-[180px]" />
        <Skeleton className="h-9 w-[180px]" />
        <Skeleton className="h-9 w-[180px] max-lg:hidden" />
      </div>
      <Rows />
    </Status>
  )
}

export function InvoiceDetailSkeleton() {
  return (
    <Status>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Card className="gap-4 p-6">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-36 w-full rounded-lg" />
          <Skeleton className="h-40 w-full rounded-lg" />
          <Skeleton className="h-20 w-full" />
        </Card>
        <div className="flex flex-col gap-4">
          <Card className="gap-3 p-6">
            <Skeleton className="h-6 w-24" />
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-4 w-full" />
            ))}
          </Card>
          <Card className="gap-3 p-6">
            <Skeleton className="h-6 w-48" />
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </Card>
        </div>
      </div>
    </Status>
  )
}

export function PaymentsSkeleton() {
  return (
    <Status>
      <Card className="gap-4 p-6">
        <Skeleton className="h-6 w-40" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-56 w-full rounded-xl" />
          ))}
        </div>
      </Card>
      <Rows n={8} h="h-[45px]" />
    </Status>
  )
}
