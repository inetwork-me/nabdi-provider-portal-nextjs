'use client'

// v1.3 «Cancel with options» display helpers shared by the booking dialog, the waiting card, the outcome card, the
// activity lines and the toasts (copy: docs/V1_3_COPY.md §1–§3). Dates read as Figma draws them:
//   whenLong  «الاثنين 5 رجب · 10:00 ص» / "Monday 5 Rajab · 10:00 AM" (titles, alerts, toasts, the waiting hint)
//   whenShort «الاثنين 5 رجب · 4:30 م» / "Mon 5 Rajab · 4:30 PM" (picked-time chips, the held times list)
//   dayTime   «الاثنين 4:30 م» / "Mon 4:30 PM" (slot-taken alert)
// Money inside sentences = formatMoney(…, { inline: true }) («150.00 ر.س» / "SAR 150.00").
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { hijriMonthName, toHijri, weekdayName } from '@/lib/dates'
import { dayOf } from '@/lib/domain/bookings'
import { formatMoney } from '@/lib/money'
import { pick } from '@/lib/format'
import { useBookingFormat } from '../requests/format'

/** «ريان» / "Rayan" from the patient's full name in the locale. */
export const firstOf = (p, locale) => pick(p?.name, locale).split(' ')[0] ?? ''

/** The refund flavour for a destination + payment method: 'wallet' | 'tamara' | 'card'. */
export const destKind = (destination, method) => (destination === 'wallet' ? 'wallet' : method === 'tamara' ? 'tamara' : 'card')

export function useOfferFormat() {
  const f = useBookingFormat()
  const tm = useTranslations('bookings.offers.methods')
  const td = useTranslations('bookings.offers.dialog')
  const { locale } = f
  return React.useMemo(() => {
    const day = (iso, style) => {
      const d = dayOf(iso)
      const h = toHijri(d)
      return `${weekdayName(d, locale, style)} ${h.day} ${hijriMonthName(h.month, locale)}`
    }
    const whenLong = (iso) => `${day(iso, 'long')} · ${f.time(iso)}`
    const whenShort = (iso) => `${day(iso, locale === 'ar' ? 'long' : 'short')} · ${f.time(iso)}`
    const dayTime = (iso) => `${weekdayName(dayOf(iso), locale, locale === 'ar' ? 'long' : 'short')} ${f.time(iso)}`
    /** «اليوم 11:00 ص» / "today 11:00 AM" when `iso` is on `now`'s day, else whenLong. */
    const whenRel = (iso, now) => (dayOf(iso) === dayOf(now) ? td('todayDeadline', { time: f.time(iso) }) : whenLong(iso))
    const money = (halalas) => formatMoney(halalas ?? 0, locale, { inline: true })
    const method = (m) => (m && tm.has(m) ? tm(m) : tm('card'))
    return { ...f, whenLong, whenShort, dayTime, whenRel, money, method }
  }, [f, tm, td, locale])
}
