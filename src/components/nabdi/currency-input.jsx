'use client'

import { useLocale } from 'next-intl'
import { InputGroup, InputGroupAddon, InputGroupDivider, InputGroupInput } from '@/components/ui/input-group'

const UNIT = { ar: 'ر.س', en: 'SAR' }

/**
 * Input Group · Currency (Figma 10:84): amount + divider + "SAR" / «ر.س» suffix at the end.
 * The value text is foreground (Figma shows it grey: DS gap, code fixes it). Latin digits, decimal keypad.
 * value / onChange are the raw input string and event (parse to halalas with sar() from lib/money).
 */
export function CurrencyInput({ value, onChange, size = 'default', className, placeholder = '0.00', ...inputProps }) {
  const locale = useLocale()
  return (
    <InputGroup size={size} className={className}>
      <InputGroupInput
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="tabular-nums"
        {...inputProps}
      />
      <InputGroupAddon align="inline-end" className="gap-2">
        <InputGroupDivider />
        <span className="type-label-xs text-muted-foreground">{UNIT[locale] ?? UNIT.en}</span>
      </InputGroupAddon>
    </InputGroup>
  )
}
