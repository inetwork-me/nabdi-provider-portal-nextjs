'use client'

// Display helpers shared by builder A's views (Requests, List, Check-ins, Detail; WAVE2_MAP §2, §5.5).
// Latin digits everywhere; Hijri first, Gregorian second with Latin months (lead decision); times «ص/م» · AM/PM.
// Counts go through ICU plurals with the number passed pre-formatted as `m` (so Arabic never gets Arabic-Indic digits).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { addDays, formatGregorian, hijriMonthName, toHijri, weekdayName } from '@/lib/dates'
import { formatTime, pick } from '@/lib/format'
import { dayOf } from '@/lib/domain/bookings'

/** «الأحد 4 رجب» / "Sun 4 Rajab" (+ « 1448» with year). */
export function hijriDay(iso, locale, { year = false, weekday = true } = {}) {
  const d = dayOf(iso)
  const h = toHijri(d)
  const wd = weekday ? `${weekdayName(d, locale, locale === 'ar' ? 'long' : 'short')} ` : ''
  return `${wd}${h.day} ${hijriMonthName(h.month, locale)}${year ? ` ${h.year}` : ''}`
}

/** "13 Dec 2026" in both languages (Latin months inside Arabic, lead decision). */
export const gregorianDay = (iso) => formatGregorian(dayOf(iso), 'en', { month: 'short' })

/** «4 رجب» from a stored Hijri 'YYYY-MM-DD' (patients.visits.lastHijri). */
export function hijriFromParts(hijri, locale) {
  if (!hijri) return ''
  const [, m, d] = hijri.split('-').map(Number)
  return `${d} ${hijriMonthName(m, locale)}`
}

/** The person's name / initials in the locale. */
export const nameOf = (p, locale) => pick(p?.name, locale)
export const initialsOf = (p, locale) => pick(p?.initials, locale)
/** 'f' | 'm' for ICU selects (unknown → 'm'). */
export const sexOf = (p) => (p?.sex === 'f' ? 'f' : 'm')

/** «د. ريم الشهري» → «د. ريم»; "Dr. Reem Al-Shehri" → "Dr. Reem". */
export function doctorShort(doctor, locale) {
  const full = pick(doctor?.name, locale)
  const parts = full.split(' ')
  return parts.length > 2 ? parts.slice(0, 2).join(' ') : full
}

/** Feminine actor heuristic for the activity log («قبلت سارة»): users carry no gender, the title does («مديرة»). */
export const isFemUser = (u) => /ة$/.test(pick(u?.title, 'ar').split(' ')[0] ?? '')

/** Hook with the formatting helpers that need translations. */
export function useBookingFormat() {
  const locale = useLocale()
  const t = useTranslations('bookings.requests')
  return React.useMemo(() => {
    const minutes = (n) => t('units.minutes', { n, m: String(n) })
    const years = (n) => t('units.years', { n, m: String(n) })
    const bookings = (n) => t('units.bookings', { n, m: String(n) })
    const time = (iso) => formatTime(iso, locale)
    /** «الأحد 4 رجب · 4:00 م» (List time column, dialogs). */
    const when = (iso, opts) => `${hijriDay(iso, locale, opts)} · ${time(iso)}`
    /** «اليوم، الأحد 4 رجب · 6:30 م» / «بكرة، …» relative to `now` (request cards). */
    const whenRelative = (iso, now) => {
      const d = dayOf(iso)
      const today = dayOf(now)
      const base = `${hijriDay(iso, locale)} · ${time(iso)}`
      if (d === today) return t('units.today', { day: base })
      if (d === addDays(today, 1)) return t('units.tomorrow', { day: base })
      return base
    }
    /** ['sms','whatsapp','app'] → «برسالة نصية وواتساب وتطبيق نبضي» / "by SMS, WhatsApp and the Nabdi app". short: «ونبضي». */
    const channelList = (keys, { short = false, by = true } = {}) => {
      const names = keys.map((k) => t(`${short ? 'sendShort' : 'sendNames'}.${k}`))
      const list = joinList(names, locale, t('units.and'))
      return by ? t('units.by', { list }) : list
    }
    return { locale, minutes, years, bookings, time, when, whenRelative, channelList }
  }, [locale, t])
}

/** AR: «أ وب وج»; EN: "a, b and c". */
export function joinList(items, locale, and) {
  if (items.length <= 1) return items.join('')
  if (locale === 'ar') return items.join(and)
  return `${items.slice(0, -1).join(', ')}${and}${items[items.length - 1]}`
}
