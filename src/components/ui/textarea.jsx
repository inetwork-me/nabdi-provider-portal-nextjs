import * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * Textarea (Figma 9:147): as Input, min-h-24 (96), py-2 px-3, grows with content (field-sizing-content).
 * size="xl" (mobile): min-h-30 (120), py-3 px-4, rounded-lg, Body 16.
 */
function Textarea({ className, size = 'default', ...props }) {
  return (
    <textarea
      data-slot="textarea"
      data-size={size}
      className={cn(
        'flex field-sizing-content w-full resize-y border border-input bg-card text-foreground shadow-xs outline-none transition-[color,border-color,box-shadow] placeholder:text-muted-foreground',
        'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
        'data-[demo=focus]:border-ring data-[demo=focus]:ring-[3px] data-[demo=focus]:ring-ring/50',
        'aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/25',
        'disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-50',
        size === 'xl' ? 'min-h-30 rounded-lg px-4 py-3 type-body' : 'min-h-24 rounded-md px-3 py-2 type-body-sm',
        className,
      )}
      {...props}
    />
  )
}

export { Textarea }
