'use client'

import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'

/**
 * Filter Chip (Figma 12:318). Off: card + border. Selected: primary-soft + primary border, check at the start,
 * optional remove (x) at the end. Use in the Filter Bar "active" row and for toggle filters.
 *
 * <FilterChip selected={on} onSelectedChange={setOn}>Dental</FilterChip>   — toggle chip (aria-pressed)
 * <FilterChip selected onRemove={() => …} removeLabel="Remove filter: In stock">In stock</FilterChip> — applied filter
 */
const base =
  'inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 type-label-sm whitespace-nowrap transition-colors'
const off = 'border-border bg-card text-foreground'
const on = 'border-primary bg-primary-soft text-primary'
const focus = 'outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'

export function FilterChip({ selected = false, onSelectedChange, onRemove, removeLabel, className, children, ...props }) {
  if (onRemove) {
    return (
      <span data-slot="filter-chip" data-selected={selected} className={cn(base, selected ? on : off, 'pe-1.5', className)} {...props}>
        {selected && <Icon name="nabdi-check" size={14} />}
        <span>{children}</span>
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel}
          className={cn(
            'relative -my-1 inline-flex size-6 items-center justify-center rounded-full hover:bg-primary/10',
            'max-md:after:absolute max-md:after:-inset-2.5',
            focus,
          )}
        >
          <Icon name="nabdi-x" size={14} />
        </button>
      </span>
    )
  }
  return (
    <button
      type="button"
      data-slot="filter-chip"
      data-selected={selected}
      aria-pressed={selected}
      onClick={() => onSelectedChange?.(!selected)}
      className={cn(base, selected ? on : cn(off, 'hover:bg-accent'), focus, 'relative max-md:after:absolute max-md:after:inset-x-0 max-md:after:-inset-y-1', className)}
      {...props}
    >
      {selected && <Icon name="nabdi-check" size={14} />}
      {children}
    </button>
  )
}
