'use client'

// Care plans formatting (client): Hijri dates without the year («6 رجب»), 12-h times (natural bidi: «9:30 ص» reads as
// drawn), the relative day of a session («اليوم» / «بكرة» / weekday), money through lib/money (halalas).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { addDays, formatHijri, weekdayName } from '@/lib/dates'
import { formatAmount, formatMoney, formatPercent } from '@/lib/money'
import { time12 } from '@/components/portal/home-care/shared'

export function usePlanFormat(today) {
  const locale = useLocale()
  const t = useTranslations('homeCare.plans.list')
  return React.useMemo(() => {
    const day = (iso) => formatHijri(iso, locale, { year: false })
    const dayName = (iso) => (iso === today ? t('today') : today && iso === addDays(today, 1) ? t('tomorrow') : weekdayName(iso, locale, 'short'))
    // The time never breaks inside a value cell («8:00 AM» stays on one line).
    const time = (hhmm) => time12(hhmm, locale).replace(' ', '\u00a0')
    return {
      locale,
      name: (x) => pick(x, locale),
      day,
      dayYear: (iso) => formatHijri(iso, locale),
      time,
      weekday: dayName,
      /** «الثلاثاء 6 رجب · 9:30 ص» / "Tomorrow 5 Rajab · 8:00 AM". */
      when: (iso, hhmm) => `${dayName(iso)} ${day(iso)} · ${time(hhmm)}`,
      money: (h, opts) => formatMoney(h, locale, opts),
      amount: (h) => formatAmount(h),
      pct: (n) => formatPercent(n, { decimals: 0, locale }),
    }
  }, [locale, t, today])
}

/** Goals typed in one field, « · » separated → names (trimmed, empty ones dropped). */
export function splitGoals(text) {
  return String(text ?? '')
    .split(/[·•,،\n]/)
    .map((x) => x.trim())
    .filter(Boolean)
}

/** Input text → halalas or NaN («1,250.5» → 125050). */
export function parseRiyals(text) {
  const s = String(text ?? '').replace(/[,\s]/g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN
  return Math.round(Number(s) * 100)
}
