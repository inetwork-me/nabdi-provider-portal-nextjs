'use client'

import * as React from 'react'
import { Progress as ProgressPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

/** Progress (Figma 13:230): h-2 primary-soft track, primary fill that grows from the logical start (right in Arabic). */
function Progress({ className, value = 0, ...props }) {
  const v = Math.max(0, Math.min(100, value ?? 0))
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      value={v}
      className={cn('relative flex h-2 w-full overflow-hidden rounded-full bg-primary-soft', className)}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className="h-full rounded-full bg-primary transition-[width] duration-300"
        style={{ width: `${v}%` }}
      />
    </ProgressPrimitive.Root>
  )
}

export { Progress }
