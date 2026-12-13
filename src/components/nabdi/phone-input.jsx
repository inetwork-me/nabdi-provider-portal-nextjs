'use client'

import { useLocale } from 'next-intl'
import { InputGroup, InputGroupAddon, InputGroupDivider, InputGroupInput } from '@/components/ui/input-group'

const LABEL = { ar: 'رقم الجوال', en: 'Mobile number' }

/**
 * Input Group · Phone (Figma 10:84): "🇸🇦 +966" prefix (foreground) + 1×20 divider + number.
 * Always LTR (dir="ltr" on the group), in Arabic too. Placeholder "5X XXX XXXX".
 */
export function PhoneInput({ value, onChange, size = 'default', className, placeholder = '5X XXX XXXX', ...inputProps }) {
  const locale = useLocale()
  return (
    <InputGroup size={size} dir="ltr" className={className}>
      <InputGroupAddon className="gap-2 text-foreground">
        <span aria-hidden="true">🇸🇦</span>
        <span className="tabular-nums">+966</span>
        <InputGroupDivider />
      </InputGroupAddon>
      <InputGroupInput
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        dir="ltr"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        aria-label={inputProps['aria-label'] ?? LABEL[locale] ?? LABEL.en}
        className="text-start tabular-nums"
        {...inputProps}
      />
    </InputGroup>
  )
}
