'use client'

// Nabdi Cart Item (DS 37:356), Type = Product (the only type Supply uses).
// Card rounded-xl border bg-card p-4 gap-4. Thumb size-16 rounded-lg bg-primary-soft with a 28 px icon in primary.
// Info: title Label + meta Body sm muted + QuantityStepper (− n +, min 1, max = stock).
// End column: line total PriceTag + Ghost sm `trash` Icon Button (aria-label + tooltip). Amounts in halalas.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { PriceTag } from '@/components/nabdi/price-tag'
import { QuantityStepper } from '@/components/nabdi/quantity-stepper'

const T = { remove: { ar: 'شيله من السلة', en: 'Remove from cart' } }

export function CartItem({ title, meta, icon = 'box', quantity, max, onQuantityChange, amount, onRemove, removeLabel, className }) {
  const locale = useLocale()
  const rm = removeLabel ?? `${T.remove[locale]}: ${title}`
  return (
    <div data-slot="cart-item" className={cn('flex items-start gap-4 rounded-xl border border-border bg-card p-4', className)}>
      <span className="inline-flex size-16 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
        <Icon name={icon} size={28} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="type-label text-foreground">{title}</div>
        {meta && <div className="type-body-sm text-muted-foreground">{meta}</div>}
        <QuantityStepper className="mt-2" value={quantity} min={1} max={max} onChange={onQuantityChange} label={title} />
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2">
        <PriceTag type="price" amount={amount} decimals />
        <SimpleTooltip label={T.remove[locale]}>
          <Button variant="ghost" size="icon-sm" aria-label={rm} onClick={onRemove} className="text-muted-foreground max-md:size-11">
            <Icon name="trash" size={16} />
          </Button>
        </SimpleTooltip>
      </div>
    </div>
  )
}
