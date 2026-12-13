'use client'

import * as React from 'react'
import { Label as LabelPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

/**
 * Label (Figma 9:158): Label sm foreground; `required` adds a red asterisk (gap 4) after the text
 * (in RTL it sits on the left, i.e. after the text in reading order — same as Figma's layer order).
 */
function Label({ className, required = false, children, ...props }) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        'flex items-center gap-1 type-label-sm text-foreground select-none',
        'group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {children}
      {required && (
        <span aria-hidden="true" className="type-label-sm text-destructive">
          *
        </span>
      )}
    </LabelPrimitive.Root>
  )
}

export { Label }
