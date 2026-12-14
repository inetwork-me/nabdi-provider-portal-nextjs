'use client'

// A DS Button that stays visible but disabled for roles without the flow (brief §6g, Wave 1 page-top `disabledReason`
// pattern): a focusable wrapper carries the tooltip «ما عندك صلاحية لهالإجراء.» since a disabled button gets no events.
//   <GatedButton flow="reply-request" onClick={…}>قبول</GatedButton>   need: 'full' (default) | 'any'
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { usePageContext } from '@/components/portal/pages/page-context'
import { allowed } from '@/components/portal/pages/route-top'

/** true when the current role may run the flow (undefined role = not gated yet). */
export function useAllowed(flow, need = 'full') {
  const { role } = usePageContext()
  return allowed(role, { flow, need })
}

export function GatedButton({ flow, need = 'full', reason, className, wrapperClassName, children, 'aria-label': ariaLabel, ...props }) {
  const tc = useTranslations('common.errors')
  const ok = useAllowed(flow, need)
  const blockedReason = !ok ? tc('forbidden') : reason
  if (blockedReason) {
    const text = React.Children.toArray(children).filter((c) => typeof c === 'string').join(' ')
    const label = ariaLabel ?? (text || undefined)
    return (
      <SimpleTooltip label={blockedReason}>
        <span
          tabIndex={0}
          role="button"
          aria-disabled="true"
          aria-label={label ? `${label}. ${blockedReason}` : blockedReason}
          data-disabled-reason={blockedReason}
          className={cn('inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring', wrapperClassName)}
        >
          <Button {...props} disabled tabIndex={-1} aria-hidden="true" className={cn('pointer-events-none', className)}>
            {children}
          </Button>
        </span>
      </SimpleTooltip>
    )
  }
  return (
    <Button aria-label={ariaLabel} className={className} {...props}>
      {children}
    </Button>
  )
}
