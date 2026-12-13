'use client'

import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'

const T = {
  ar: { placeholder: 'كود الخصم', apply: 'طبّق' },
  en: { placeholder: 'Promo code', apply: 'Apply' },
}

/**
 * Input Group · Coupon (Figma 10:84): ticket-discount icon + code + gold Apply chip at the end
 * (bg-offer rounded-sm px-2.5 py-1, Label xs; padding-end 4). Gold because it is an offer.
 */
export function CouponInput({ value, onChange, onApply, applying = false, size = 'default', className, placeholder, ...inputProps }) {
  const locale = useLocale()
  const t = T[locale] ?? T.en
  return (
    <InputGroup size={size} className={cn('pe-1', className)}>
      <InputGroupAddon>
        <Icon name="ticket-discount" />
      </InputGroupAddon>
      <InputGroupInput
        value={value}
        onChange={onChange}
        placeholder={placeholder ?? t.placeholder}
        autoCapitalize="characters"
        autoComplete="off"
        onKeyDown={(e) => {
          if (e.key === 'Enter') onApply?.(e.currentTarget.value)
        }}
        {...inputProps}
      />
      <InputGroupAddon align="inline-end">
        <button
          type="button"
          disabled={applying}
          onClick={(e) => onApply?.(e.currentTarget.closest('[data-slot=input-group]')?.querySelector('input')?.value)}
          className="rounded-sm bg-offer px-2.5 py-1 type-label-xs text-offer-foreground outline-none transition-colors hover:bg-offer/90 focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-80"
        >
          {t.apply}
        </button>
      </InputGroupAddon>
    </InputGroup>
  )
}
