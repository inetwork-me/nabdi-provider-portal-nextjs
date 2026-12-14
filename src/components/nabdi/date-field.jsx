'use client'

import { useState } from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { formatGregorian, formatGregorianNumeric, formatHijri, formatHijriNumeric, formatReadout } from '@/lib/dates'
import { Icon } from '@/components/icons'
import { controlVariants } from '@/components/ui/input'
import { DatePicker } from '@/components/nabdi/date-picker'
import { useCalendarPreference } from '@/components/nabdi/calendar-switch'

const T = {
  ar: { placeholder: 'يوم/شهر/سنة', hijri: 'هـ', gregorian: 'م', label: 'اختر التاريخ' },
  en: { placeholder: 'dd/mm/yyyy', hijri: 'AH', gregorian: '', label: 'Pick a date' },
}

/** "15/06/1448 AH" · «15/06/1448 هـ» · "26/11/2026" · «26/11/2026 م» */
export function formatDateFieldValue(iso, calendar, locale) {
  const t = T[locale] ?? T.en
  const num = calendar === 'gregorian' ? formatGregorianNumeric(iso) : formatHijriNumeric(iso)
  const suffix = t[calendar === 'gregorian' ? 'gregorian' : 'hijri']
  return { num, suffix }
}

/**
 * Date Field (Figma 10:174): looks like Input — value dd/mm/yyyy (Hijri by default, Gregorian if the user picked it
 * in the switch) + calendar-1 16 muted at the end. Opens the shared Date Picker (Popover ≥ 768, Bottom Sheet below).
 * Never <input type="date">.
 * Props: { value (ISO 'YYYY-MM-DD'), onChange(iso), placeholder, disabled, invalid, id, size, 'aria-label',
 *          calendar (force 'hijri' | 'gregorian'), display ('numeric' default | 'long' → «1 جمادى الآخرة 1448» /
 *          "1 Jumada II 1448", month in words, no suffix), today, minDate, maxDate, isDateDisabled(iso), className }
 */
export function DateField({
  value,
  onChange,
  placeholder,
  disabled = false,
  invalid = false,
  id,
  size = 'default',
  'aria-label': ariaLabel,
  calendar: calendarProp,
  display = 'numeric',
  today,
  minDate,
  maxDate,
  isDateDisabled,
  className,
  ...props
}) {
  const locale = useLocale()
  const t = T[locale] ?? T.en
  const [pref] = useCalendarPreference()
  const calendar = calendarProp ?? pref
  const [open, setOpen] = useState(false)
  const shown = !value
    ? null
    : display === 'long'
      ? { num: calendar === 'gregorian' ? formatGregorian(value, locale, { month: 'long' }) : formatHijri(value, locale), suffix: '', long: true }
      : formatDateFieldValue(value, calendar, locale)

  return (
    <DatePicker
      value={value}
      onChange={onChange}
      open={open}
      onOpenChange={setOpen}
      today={today}
      minDate={minDate}
      maxDate={maxDate}
      disabled={isDateDisabled}
    >
      {/* aria-controls is added at runtime by the Radix Popover/Drawer trigger (asChild). */}
      <button
        type="button"
        // eslint-disable-next-line jsx-a11y/role-has-required-aria-props
        role="combobox"
        id={id}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel ? `${ariaLabel}${value ? `: ${formatReadout(value, locale)}` : ''}` : undefined}
        data-slot="date-field"
        data-state={open ? 'open' : 'closed'}
        className={cn(
          controlVariants({ size }),
          'justify-between text-start data-[state=open]:border-ring',
          !shown && 'text-muted-foreground',
          className,
        )}
        {...props}
      >
        {shown ? (
          <span className="flex min-w-0 items-center gap-1 truncate">
            {shown.long ? <span className="truncate tabular-nums">{shown.num}</span> : <bdi className="tabular-nums">{shown.num}</bdi>}
            {shown.suffix && <span>{shown.suffix}</span>}
          </span>
        ) : (
          <span className="truncate">{placeholder ?? t.placeholder}</span>
        )}
        <Icon name="calendar-1" className="text-muted-foreground" aria-hidden="true" />
        {!ariaLabel && !id && <span className="sr-only">{t.label}</span>}
      </button>
    </DatePicker>
  )
}
