'use client'

import * as React from 'react'
import { Checkbox as CheckboxPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'
import { Check } from '@/components/icons'

/**
 * Checkbox (Figma 11:30): size-4 rounded-sm, unchecked bg-card border-input shadow-xs;
 * checked / indeterminate bg-primary border-primary with a primary-foreground mark.
 * Focus ring · disabled 50% · invalid (aria-invalid) destructive border (+ ring when checked).
 * Pass checked="indeterminate" for the mixed state. Hit area grows to 44 below md via an invisible ::after.
 * The mark carries its own `text-primary-foreground` so a parent that recolours bare icons (Command rows:
 * `[&_svg:not([class*='text-'])]:text-muted-foreground`) can't turn it grey/black.
 */
function Checkbox({ className, ...props }) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        'peer group/checkbox relative size-4 shrink-0 rounded-sm border border-input bg-card text-primary-foreground shadow-xs outline-none transition-[color,background-color,border-color,box-shadow]',
        'after:absolute after:-inset-3.5 md:after:-inset-1',
        'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
        'data-[demo=focus]:border-ring data-[demo=focus]:ring-[3px] data-[demo=focus]:ring-ring/50',
        'data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary',
        'aria-invalid:border-destructive aria-invalid:data-[state=checked]:border-destructive aria-invalid:data-[state=indeterminate]:border-destructive aria-invalid:data-[state=checked]:ring-[3px] aria-invalid:data-[state=checked]:ring-destructive/25',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" className="grid place-content-center text-current">
        <Check size={12} strokeWidth={2.25} className="text-primary-foreground group-data-[state=indeterminate]/checkbox:hidden" />
        <span className="hidden h-0.5 w-2 rounded-full bg-primary-foreground group-data-[state=indeterminate]/checkbox:block" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
