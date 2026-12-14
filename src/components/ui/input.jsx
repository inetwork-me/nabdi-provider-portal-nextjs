import * as React from 'react'
import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

/**
 * Shared control box for Input (9:126), Select trigger (10:125), Date Field (10:174), Input Group (10:84).
 * bg-card border-input shadow-xs, Body sm, placeholder muted. Sizes: default h-9 px-3 rounded-md ·
 * lg h-11 Body 16 · xl (mobile) h-12 px-4 rounded-lg Body 16 icons 20.
 * States: focus (border-ring + 3px ring/50) · disabled (bg-muted, 50%) · invalid via aria-invalid (destructive border + ring/25).
 * data-demo="focus" forces the focus look for the DS showcase.
 */
const controlVariants = cva(
  [
    'flex w-full min-w-0 items-center border border-input bg-card text-foreground shadow-xs outline-none',
    'transition-[color,border-color,box-shadow]',
    'placeholder:text-muted-foreground',
    'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
    'data-[demo=focus]:border-ring data-[demo=focus]:ring-[3px] data-[demo=focus]:ring-ring/50',
    'aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/25',
    'disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-50 data-[disabled=true]:cursor-not-allowed data-[disabled=true]:bg-muted data-[disabled=true]:opacity-50',
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      size: {
        default: 'h-9 gap-2 rounded-md px-3 type-body-sm max-lg:h-11',
        lg: 'h-11 gap-2 rounded-md px-3 type-body',
        xl: "h-12 gap-2 rounded-lg px-4 type-body [&_svg:not([class*='size-'])]:size-5",
      },
    },
    defaultVariants: { size: 'default' },
  },
)

function Input({ className, type = 'text', size = 'default', ...props }) {
  return (
    <input
      type={type}
      data-slot="input"
      data-size={size}
      className={cn(
        controlVariants({ size }),
        'selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:type-label-sm file:text-foreground',
        className,
      )}
      {...props}
    />
  )
}

export { Input, controlVariants }
