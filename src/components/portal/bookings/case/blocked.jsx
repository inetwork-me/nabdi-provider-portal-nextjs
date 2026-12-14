'use client'

// Role-only control inside the page body (brief §6g, same pattern as page-top's Blocked): the control stays visible,
// disabled, and a focusable wrapper carries the tooltip with the reason (disabled buttons get no pointer / focus events).
import { cn } from '@/lib/utils'
import { SimpleTooltip } from '@/components/ui/tooltip'

export function Blocked({ reason, label, className, children }) {
  if (!reason) return children
  return (
    <SimpleTooltip label={reason}>
      <span
        tabIndex={0}
        role="button"
        aria-disabled="true"
        aria-label={`${label}. ${reason}`}
        data-disabled-reason={reason}
        className={cn('inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring', className)}
      >
        {children}
      </span>
    </SimpleTooltip>
  )
}
