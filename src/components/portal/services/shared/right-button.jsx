'use client'

// A DS Button gated by a row right (services rights.edit / rights.toggle are per row: the coordinator edits home rows
// only). Without the right it stays visible, disabled, with the reason as a tooltip on a focusable wrapper (brief §6g).
import * as React from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'

export function RightButton({ reason, children, className, 'aria-label': ariaLabel, ...props }) {
  if (reason) {
    const text = React.Children.toArray(children).filter((c) => typeof c === 'string').join(' ')
    const label = ariaLabel ?? text
    return (
      <SimpleTooltip label={reason}>
        <span tabIndex={0} role="button" aria-disabled="true" aria-label={label ? `${label}. ${reason}` : reason} data-disabled-reason={reason} className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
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
