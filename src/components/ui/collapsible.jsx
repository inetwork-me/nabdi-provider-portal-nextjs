'use client'

import { Collapsible as CollapsiblePrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

/**
 * Collapsible (Figma 22:250): title row (Label sm) + Outline icon-sm toggle (`arrow-swap-vertical`, aria-label) at the end;
 * the first item stays visible, the rest live in <CollapsibleContent>. Item rows: rounded-md border px-4 py-2.5 Body sm.
 */
function Collapsible({ className, ...props }) {
  return <CollapsiblePrimitive.Root data-slot="collapsible" className={cn('flex flex-col gap-2', className)} {...props} />
}

function CollapsibleTrigger(props) {
  return <CollapsiblePrimitive.CollapsibleTrigger data-slot="collapsible-trigger" {...props} />
}

function CollapsibleContent({ className, ...props }) {
  return (
    <CollapsiblePrimitive.CollapsibleContent
      data-slot="collapsible-content"
      className={cn('flex flex-col gap-2 overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down', className)}
      {...props}
    />
  )
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent }
