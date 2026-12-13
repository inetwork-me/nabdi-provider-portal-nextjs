import { cn } from '@/lib/utils'

/** Skeleton (Figma 13:256). Blocks are bg-muted + pulse; they sit at the logical start (RTL-aware; Figma has no Dir). */
function Skeleton({ className, ...props }) {
  return <div data-slot="skeleton" aria-hidden="true" className={cn('animate-pulse rounded-md bg-muted', className)} {...props} />
}

/** Type=Line: two 12 px bars, gap 8. */
function SkeletonLines({ className, ...props }) {
  return (
    <div className={cn('flex flex-col items-start gap-2', className)} {...props}>
      <Skeleton className="h-3 w-full max-w-[200px]" />
      <Skeleton className="h-3 w-full max-w-[140px]" />
    </div>
  )
}

/** Type=Card: card p-4 gap-2 with a 240×120 block and two lines (200 / 140). `label` = sr-only loading text. */
function SkeletonCard({ className, label, ...props }) {
  return (
    <div
      data-slot="skeleton-card"
      role="status"
      className={cn('flex h-full flex-col items-start gap-2 rounded-xl border border-border bg-card p-4', className)}
      {...props}
    >
      <Skeleton className="h-[120px] w-full max-w-[240px] rounded-lg" />
      <Skeleton className="h-3 w-full max-w-[200px]" />
      <Skeleton className="h-3 w-full max-w-[140px]" />
      {label && <span className="sr-only">{label}</span>}
    </div>
  )
}

export { Skeleton, SkeletonLines, SkeletonCard }
