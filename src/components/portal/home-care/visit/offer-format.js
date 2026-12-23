'use client'

// v1.3 Cancel with options (builder B): formatting helpers of the visit offer dialog, the waiting card and the toasts.
// Dates are Hijri like the rest of the app, times 12-h with Latin digits. `today` = the demo clock's date (YYYY-MM-DD),
// passed down from the page (nowFor(settings)).
//   day(date)        «اليوم» / «الاثنين 5 رجب» · "Today" / "Mon 5 Rajab"       (option rows: «{day} · {time}»)
//   when(date, time) «اليوم 2:30 م» / «الاثنين 5 رجب 2:30 م» · "today at 2:30 PM" / "Monday 5 Rajab at 2:30 PM"
//   deadline(iso)    «12:30 م» (same day) / «الاثنين 5 رجب · 8:00 ص»               (dialog Alert, toasts)
//   deadlineLong(iso) «اليوم 12:30 م» / "12:30 PM today"                          (waiting card, timeline)
//   channels(keys)   «برسالة نصية وواتساب والبريد وتطبيق نبضي» / "by SMS, WhatsApp, email and the Nabdi app"
import { useLocale, useTranslations } from 'next-intl'
import { formatHijri, weekdayName } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { pick } from '@/lib/format'
import { time12 } from '@/components/portal/home-care/shared/session-row'

/** The order the patient's channels are named in (Figma «نرسل له الأوقات برسالة نصية وواتساب والبريد وتطبيق نبضي»). */
export const OFFER_CHANNELS = ['sms', 'whatsapp', 'email', 'app']

/** 'YYYY-MM-DDTHH:MM:SS+03:00' → date / 'HH:MM' (Riyadh wall clock, the store always writes +03:00). */
export const dateOfIso = (iso) => String(iso ?? '').slice(0, 10)
export const hhmmOfIso = (iso) => String(iso ?? '').slice(11, 16)
export const sexOf = (x) => (x?.sex === 'f' ? 'f' : 'm')

export function useOfferFormat(today) {
  const locale = useLocale()
  const t = useTranslations('homeCare')
  const td = useTranslations('homeCare.offers.dialog')
  const tch = useTranslations('homeCare.offers.channels')
  const time = (hhmm) => time12(hhmm, locale)
  // Weekday only (B 2091:20451 slot-taken title «وقت الاثنين 11:00 ص…»).
  const weekday = (date) => (date === today ? t('visits.today') : weekdayName(date, locale, 'long'))
  const day = (date, style = 'short') => (date === today ? t('visits.today') : `${weekdayName(date, locale, style)} ${formatHijri(date, locale, { year: false })}`)
  const when = (date, time_) => (date === today ? td('today', { time: time(time_) }) : td('onDay', { day: day(date, 'long'), time: time(time_) }))
  const deadline = (iso) => (dateOfIso(iso) === today ? time(hhmmOfIso(iso)) : `${day(dateOfIso(iso))} · ${time(hhmmOfIso(iso))}`)
  const deadlineLong = (iso) => {
    if (dateOfIso(iso) !== today) return deadline(iso)
    return locale === 'ar' ? `${t('visits.today')} ${time(hhmmOfIso(iso))}` : `${time(hhmmOfIso(iso))} today`
  }
  const names = (keys = []) => {
    const list = OFFER_CHANNELS.filter((k) => keys.includes(k)).map((k) => tch(`names.${k}`))
    if (list.length <= 1) return list.join('')
    if (locale === 'ar') return list.join(tch('and'))
    return `${list.slice(0, -1).join(', ')}${tch('and')}${list[list.length - 1]}`
  }
  const service = (row) => (row?.serviceKey ? t(`services.${row.serviceKey}`) : pick(row?.serviceName, locale))
  return {
    locale,
    time,
    day,
    weekday,
    when,
    deadline,
    deadlineLong,
    channels: (keys) => tch('by', { list: names(keys) }),
    money: (h) => formatMoney(h ?? 0, locale, { inline: true }),
    method: (m) => (m && td.has(`methods.${m}`) ? td(`methods.${m}`) : (m ?? '')),
    name: (n) => pick(n, locale),
    first: (n) => (pick(n, locale) || '').split(/\s+/)[0] ?? '',
    service,
    /** EN mid-sentence service reads lower-case («blood sample» in "His visit is today at 2:30 PM · blood sample"). */
    serviceInline: (row) => {
      const s = service(row) || ''
      return locale === 'en' && /^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s
    },
  }
}
