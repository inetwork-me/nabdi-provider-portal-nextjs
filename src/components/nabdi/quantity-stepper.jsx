'use client'

// Quantity stepper (inside Cart Item 37:356; standalone gap map §6.16). 104×32: − · n · +.
// Keeps the − n + order in BOTH directions (number-line order, DS review fix) → the row is dir="ltr".
// min 1, max = stock. Buttons are Outline Icon Buttons with aria-labels; 44 px targets below md.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'

const T = {
  dec: { ar: 'نقّص الكمية', en: 'Decrease quantity' },
  inc: { ar: 'زوّد الكمية', en: 'Increase quantity' },
  qty: { ar: 'الكمية', en: 'Quantity' },
}

const btn =
  'inline-flex size-8 items-center justify-center rounded-md border border-input bg-card text-foreground shadow-xs outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 max-md:size-11'

export function QuantityStepper({ value, onChange, min = 1, max = Infinity, step = 1, label, disabled, className }) {
  const locale = useLocale()
  const set = (v) => onChange?.(Math.min(max, Math.max(min, v)))
  return (
    <div
      role="group"
      aria-label={label ?? T.qty[locale]}
      dir="ltr"
      data-slot="quantity-stepper"
      className={cn('inline-flex w-fit items-center gap-0', className)}
    >
      <button type="button" className={btn} aria-label={T.dec[locale]} disabled={disabled || value <= min} onClick={() => set(value - step)}>
        <Icon name="minus" size={16} />
      </button>
      <output aria-live="polite" className="min-w-10 px-1 text-center type-label tabular-nums text-foreground">
        {value}
      </output>
      <button type="button" className={btn} aria-label={T.inc[locale]} disabled={disabled || value >= max} onClick={() => set(value + step)}>
        <Icon name="add" size={16} />
      </button>
    </div>
  )
}
