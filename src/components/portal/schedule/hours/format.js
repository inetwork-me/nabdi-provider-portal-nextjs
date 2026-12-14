'use client'

// Display helpers of builder A's Schedule tabs (Working days, Staff schedules, Booking rules; WAVE3_MAP §2.1–2.3).
// Latin digits, times «8:00 ص» / "8:00 AM" (wrapped in <bdi> by the callers so they stay LTR inside Arabic),
// Hijri first. Branch names: `short` «فرع العزيزية» / "Aziziyah branch"; `bare` drops the word branch
// («العزيزية» / "Aziziyah") for the drawn «خلّ دوام العزيزية» / "the Aziziyah shift".
import { formatTime, pick } from '@/lib/format'
import { hijriMonthName, toHijri, weekdayName } from '@/lib/dates'

/** 'HH:MM' → «8:00 ص» / "8:00 AM". */
export const timeLabel = (hhmm, locale) => (hhmm ? formatTime(`2026-01-01T${hhmm}:00+03:00`, locale) : '')

/** Compact EN chip time "8 AM" (no minutes on the hour); AR keeps «8:00 ص» as drawn. */
export function chipTime(hhmm, locale) {
  const full = timeLabel(hhmm, locale)
  return locale === 'en' ? full.replace(':00', '') : full
}

/** «الثلاثاء 6 رجب» / "Tue 6 Rajab" (+ year). */
export function hijriDayLabel(iso, locale, { weekday = true, year = false } = {}) {
  const h = toHijri(iso)
  const wd = weekday ? `${weekdayName(iso, locale, locale === 'ar' ? 'long' : 'short')} ` : ''
  return `${wd}${h.day} ${hijriMonthName(h.month, locale)}${year ? ` ${h.year}` : ''}`
}

export const branchShort = (b, locale) => pick(b?.short ?? b?.name, locale)
/** «فرع النسيم» → «النسيم»; "Al Naseem branch" → "Al Naseem". */
export function branchBare(b, locale) {
  const s = branchShort(b, locale)
  return locale === 'ar' ? s.replace(/^فرع\s+/, '') : s.replace(/\s+branch$/i, '')
}

/** Plural helper params: { n, m } with m as Latin text (never Arabic-Indic digits). */
export const count = (n) => ({ n, m: String(n) })
