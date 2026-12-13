'use client'

// Load bar (composition C5b; Home care › Practitioners today 2025:54, Dashboard 57:5753 `Bar |r=0.400`).
// Caption muted label above («2 من 5 زيارات» / "2 of 5 visits"), DS Progress track h-1.5 bg-muted, fill primary from
// the logical start (right in Arabic); the fill turns amber (`warning`) at `warnAt` (drawn: Majed 3 of 4 = 75 % amber,
// Nawaf 4 of 6 = 67 % purple → default 0.75). Width by className (w-20 Home care, w-[140px] Dashboard).
// Also used bare (label={false}) as the month-calendar day load bar (h-1).
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Progress } from '@/components/ui/progress'

const T = {
  visits: { ar: (d, c) => `${d} من ${c} زيارات`, en: (d, c) => `${d} of ${c} visits` },
}

/** Track + fill only. value 0–1; amber → warning fill. */
export function LoadTrack({ value = 0, amber = false, className, ...props }) {
  return (
    <Progress
      value={Math.round(Math.max(0, Math.min(1, value)) * 100)}
      className={cn(
        'h-1.5 bg-muted',
        amber && '[&>[data-slot=progress-indicator]]:bg-warning',
        className,
      )}
      {...props}
    />
  )
}

/**
 * done / capacity. label: custom node, or false to hide (default «2 من 5 زيارات»).
 * warnAt: ratio from which the fill is amber (default 0.75). trackClassName: e.g. "h-1".
 */
export function LoadBar({ done = 0, capacity = 1, warnAt = 0.75, label, className, trackClassName }) {
  const locale = useLocale()
  const ratio = capacity ? done / capacity : 0
  const text = label === undefined ? T.visits[locale](done, capacity) : label
  return (
    <div data-slot="load-bar" className={cn('flex w-20 flex-col gap-1', className)}>
      {text !== false && <span className="whitespace-nowrap type-caption tabular-nums text-muted-foreground">{text}</span>}
      <LoadTrack value={ratio} amber={ratio >= warnAt} className={trackClassName} aria-label={typeof text === 'string' ? text : undefined} />
    </div>
  )
}
