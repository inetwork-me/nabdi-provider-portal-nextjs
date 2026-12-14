import { hijriMonthName, toHijri, weekdayName } from '@/lib/dates'
import { formatClock } from '@/components/portal/booking-calendar'

/** «الاثنين 5 رجب · 4:30 م» / "Mon 5 Rajab · 4:30 PM" (the step-4 footer line and the summary «الموعد»). */
export function slotLabel(date, time, locale) {
  if (!date) return ''
  const h = toHijri(date)
  const day = `${weekdayName(date, locale, locale === 'ar' ? 'long' : 'short')} ${h.day} ${hijriMonthName(h.month, locale)}`
  return time ? `${day} · ${formatClock(time, locale)}` : day
}

/** Week (Sunday) that contains an ISO day. */
export const sundayOf = (iso) => {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - d.getUTCDay())
  return d.toISOString().slice(0, 10)
}
