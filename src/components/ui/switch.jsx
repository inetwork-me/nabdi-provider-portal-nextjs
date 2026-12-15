'use client'

import * as React from 'react'
import { Switch as SwitchPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

/**
 * Switch (Figma 11:68): track default h-5 w-9 (sm h-4 w-7), rounded-full p-0.5; off bg-input, on bg-primary.
 * Thumb size-4 (sm size-3) bg-card shadow-sm. Mirrors under dir=rtl: off thumb at the start (right in AR),
 * on thumb at the end. Hit area grows to 44 × 44 below md (default 36+8 × 20+24; sm 28+16 × 16+28).
 */
function Switch({ className, size = 'default', ...props }) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        'peer group/switch relative inline-flex shrink-0 items-center rounded-full p-0.5 outline-none transition-colors',
        'after:absolute after:-inset-x-1 after:-inset-y-3 data-[size=sm]:after:-inset-x-2 max-md:data-[size=sm]:after:-inset-y-3.5 md:after:inset-y-0',
        'data-[size=default]:h-5 data-[size=default]:w-9 data-[size=sm]:h-4 data-[size=sm]:w-7',
        'data-[state=checked]:bg-primary data-[state=unchecked]:bg-input',
        'focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[demo=focus]:ring-[3px] data-[demo=focus]:ring-ring/50',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          'pointer-events-none block rounded-full bg-card shadow-sm ring-0 transition-transform',
          'group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3',
          'data-[state=unchecked]:translate-x-0',
          'group-data-[size=default]/switch:data-[state=checked]:translate-x-4 group-data-[size=sm]/switch:data-[state=checked]:translate-x-3',
          'rtl:group-data-[size=default]/switch:data-[state=checked]:-translate-x-4 rtl:group-data-[size=sm]/switch:data-[state=checked]:-translate-x-3',
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
