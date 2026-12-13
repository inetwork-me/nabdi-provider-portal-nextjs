'use client'

import { forwardRef } from 'react'
import { cn } from '@/lib/utils'

/**
 * Day Chip (Figma 39:307). States × Dir: Default 39:283/39:287 · Selected 39:291/39:295 · Disabled 39:299/39:303 ·
 * Hover 52:455/52:463 · Focus 52:459/52:467.
 * 56×76 rounded-lg, centred: weekday (Caption muted) · Hijri day (Title, foreground) · Gregorian day (Caption muted).
 * Default card + border; Hover accent; Focus border-ring + Focus/Ring; Selected primary (all three lines primary-foreground);
 * Disabled (closed or fully booked) muted + 60% opacity, not selectable (aria-disabled, still focusable for arrow keys).
 * A radio inside the day strip radiogroup (Time-slot Picker). data-demo="hover" | "focus" for the DS showcase.
 */
export const DayChip = forwardRef(function DayChip(
  { weekday, day, altDay, selected = false, disabled = false, onSelect, className, onClick, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      role="radio"
      aria-checked={selected}
      aria-disabled={disabled || undefined}
      data-slot="day-chip"
      data-state={disabled ? 'disabled' : selected ? 'selected' : 'default'}
      onClick={(e) => {
        onClick?.(e)
        if (!disabled) onSelect?.()
      }}
      className={cn(
        'flex h-[76px] w-14 shrink-0 flex-col items-center justify-center rounded-lg border tabular-nums outline-none',
        'transition-[color,background-color,border-color,box-shadow]',
        'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
        'data-[demo=focus]:border-ring data-[demo=focus]:ring-[3px] data-[demo=focus]:ring-ring/50',
        !selected && !disabled && 'border-border bg-card hover:bg-accent data-[demo=hover]:bg-accent',
        selected && !disabled && 'border-transparent bg-primary text-primary-foreground',
        disabled && 'cursor-not-allowed border-transparent bg-muted text-muted-foreground opacity-60',
        className,
      )}
      {...props}
    >
      <span className={cn('type-caption', !selected && !disabled && 'text-muted-foreground')}>{weekday}</span>
      <span className={cn('type-title', !selected && !disabled && 'text-foreground')}>{day}</span>
      <span className={cn('type-caption', !selected && !disabled && 'text-muted-foreground')}>{altDay}</span>
    </button>
  )
})
