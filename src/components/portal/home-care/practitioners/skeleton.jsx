// Practitioners tab loading body (same layout as the page: filters row, then the 6-row table card).
import { Skeleton } from '@/components/ui/skeleton'

export function PractitionersSkeleton() {
  return (
    <div className="flex min-w-0 flex-col gap-6" aria-busy="true">
      <div className="flex gap-3">
        <Skeleton className="h-9 flex-1 rounded-md" />
        <Skeleton className="h-9 w-[150px] rounded-md lg:w-[200px]" />
      </div>
      <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3">
            <Skeleton className="size-10 rounded-full" />
            <Skeleton className="h-4 flex-1 rounded" />
            <Skeleton className="h-4 w-[170px] rounded" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  )
}
